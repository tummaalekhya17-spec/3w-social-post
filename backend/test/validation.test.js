import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSignup, normalizePost, normalizeComment } from '../src/validation.js';

export const sampleImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WjOcAAAAASUVORK5CYII=';
test('signup normalizes email and username and rejects invalid credentials', () => {
  assert.deepEqual(normalizeSignup({ username: ' Alice_1 ', email: ' Alice@Example.com ', password: 'password123' }), { username: 'alice_1', email: 'alice@example.com', password: 'password123' });
  assert.throws(() => normalizeSignup({ username: 'a', email: 'x', password: 'short' }));
  assert.throws(() => normalizeSignup({ username: 'valid', email: 'a@example.com', password: 'short' }));
});
test('text-only, image-only and combined posts are valid', () => {
  assert.deepEqual(normalizePost({ text: ' hello ' }), { text: 'hello', image: '' });
  assert.deepEqual(normalizePost({ image: sampleImage }), { text: '', image: sampleImage });
  assert.deepEqual(normalizePost({ text: 'Hi', image: sampleImage }), { text: 'Hi', image: sampleImage });
});
test('blank posts and disguised images are rejected', () => {
  assert.throws(() => normalizePost({ text: '  ' }));
  assert.throws(() => normalizePost({ image: 'data:image/svg+xml;base64,AAAA' }));
  assert.throws(() => normalizePost({ image: 'data:image/png;base64,AAAA' }));
  assert.throws(() => normalizePost({ text: 'a'.repeat(2001) }));
});
test('comment trims text and enforces limits', () => {
  assert.equal(normalizeComment({ text: ' hello ' }), 'hello');
  assert.throws(() => normalizeComment({ text: '  ' }));
  assert.throws(() => normalizeComment({ text: 'a'.repeat(501) }));
});
