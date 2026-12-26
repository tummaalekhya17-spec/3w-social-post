import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Post } from '../src/models/Post.js';

const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WjOcAAAAASUVORK5CYII=';
test('complete API workflow against MongoDB', { timeout: 180000 }, async () => {
  let instance;
  try {
    const uri = process.env.TEST_MONGODB_URI || (instance = await MongoMemoryServer.create({ instance: { args: ['--nounixsocket', '--setParameter', 'diagnosticDataCollectionEnabled=false'] } }), instance.getUri());
    await mongoose.connect(uri, { dbName: 'socialpost_test_' + Date.now() });
    await Promise.all([User.init(), Post.init()]);
    const app = createApp({ jwtSecret: 'test-key-only-not-for-production-123456789', allowedOrigins: ['http://localhost:5173'] });
    const client = request(app);
    await client.get('/api/health').expect(200);
    const alice = { username: 'alice', email: 'alice@example.com', password: 'SecurePass123' };
    const bob = { username: 'bob', email: 'bob@example.com', password: 'SecurePass456' };
    const signup = await client.post('/api/auth/signup').send(alice).expect(201);
    assert.equal(signup.body.user.username, 'alice');
    assert.equal(signup.body.user.passwordHash, undefined);
    assert.notEqual((await User.findOne({ email: alice.email }).select('+passwordHash')).passwordHash, alice.password);
    await client.post('/api/auth/signup').send(alice).expect(409);
    await client.post('/api/auth/signup').send(bob).expect(201);
    await client.post('/api/auth/login').send({ email: alice.email, password: 'incorrect' }).expect(401);
    const logIn = async account => (await client.post('/api/auth/login').send({ email: account.email, password: account.password }).expect(200)).body;
    const a = await logIn(alice);
    const b = await logIn(bob);
    const auth = token => 'Bearer ' + token;
    const bearerA = auth(a.token), bearerB = auth(b.token);
    await client.get('/api/auth/me').set('Authorization', bearerA).expect(200);
    await client.get('/api/auth/me').set('Authorization', 'Bearer invalid').expect(401);
    await client.post('/api/posts').send({ text: 'Unauthenticated' }).expect(401);
    await client.post('/api/posts').set('Authorization', bearerA).send({ text: '   ' }).expect(400);
    const create = async (bearer, body) => (await client.post('/api/posts').set('Authorization', bearer).send(body).expect(201)).body.post;
    const first = await create(bearerA, { text: 'Hello from Alice!' });
    await create(bearerB, { image });
    await create(bearerA, { text: 'Photo and text', image });
    for (let i = 0; i < 4; i++) await create(bearerB, { text: 'Update ' + i });
    const feed = (await client.get('/api/posts?limit=5').expect(200)).body;
    assert.equal(feed.posts.length, 5);
    assert.ok(feed.nextCursor);
    const next = (await client.get('/api/posts').query({ limit: 5, cursor: feed.nextCursor }).expect(200)).body;
    assert.equal(next.posts.length, 2);
    assert.equal(next.nextCursor, null);
    assert.equal(new Set([...feed.posts, ...next.posts].map(post => post._id)).size, 7);
    const mine = (await client.get('/api/posts').query({ author: a.user.id }).expect(200)).body;
    assert.equal(mine.posts.length, 2);
    assert.equal(mine.posts.every(post => post.author.userId === a.user.id), true);

    const like = liked => client.put('/api/posts/' + first._id + '/like').set('Authorization', bearerB).send({ liked }).expect(200);
    await Promise.all([like(true), like(true)]);
    let current = await Post.findById(first._id);
    assert.equal(current.likes.length, 1);
    assert.equal(current.likes[0].username, 'bob');
    await like(false);
    await like(true);
    await client.post('/api/posts/' + first._id + '/comments').set('Authorization', bearerB).send({ text: '' }).expect(400);
    const comment = await client.post('/api/posts/' + first._id + '/comments').set('Authorization', bearerB).send({ text: 'Nice post!' }).expect(201);
    assert.equal(comment.body.post.likeCount, 1);
    assert.equal(comment.body.post.commentCount, 1);
    assert.equal(comment.body.post.comments[0].username, 'bob');
    // Public feed preserves counts and names after independent requests.
    const final = (await client.get('/api/posts').query({ author: a.user.id }).expect(200)).body.posts.find(post => post._id === first._id);
    assert.equal(final.comments[0].text, 'Nice post!');
    assert.equal(final.likes[0].username, 'bob');
    // Global ranked filters, literal search, and ranked cursor pagination.
    for (const sort of ['liked', 'discussed']) {
      const ranked = (await client.get('/api/posts').query({ sort, limit: 3 }).expect(200)).body;
      assert.equal(ranked.posts[0]._id, first._id);
      assert.ok(ranked.nextCursor);
      const second = (await client.get('/api/posts').query({ sort, limit: 3, cursor: ranked.nextCursor }).expect(200)).body;
      const third = (await client.get('/api/posts').query({ sort, limit: 3, cursor: second.nextCursor }).expect(200)).body;
      assert.equal(new Set([...ranked.posts, ...second.posts, ...third.posts].map(p => p._id)).size, 7);
      assert.equal(third.nextCursor, null);
      await client.get('/api/posts').query({ sort: 'latest', cursor: ranked.nextCursor }).expect(400);
    }
    const searched = (await client.get('/api/posts').query({ q: 'hello from' }).expect(200)).body;
    assert.equal(searched.posts.length, 1);
    assert.equal(searched.posts[0]._id, first._id);
    const byUser = (await client.get('/api/posts').query({ q: 'Alice', sort: 'liked' }).expect(200)).body;
    assert.equal(byUser.posts.length, 2);
    assert.equal(byUser.posts[0]._id, first._id);
    const literal = (await client.get('/api/posts').query({ q: '.*' }).expect(200)).body;
    assert.equal(literal.posts.length, 0);
    await client.get('/api/posts').query({ sort: 'unknown' }).expect(400);
    const collections = (await mongoose.connection.db.listCollections().toArray()).map(c => c.name).sort();
    assert.deepEqual(collections, ['posts', 'users']);
  } finally {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (instance) await instance.stop();
  }
});
