import { Router } from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { Post } from '../models/Post.js';
import { requireAuth } from '../auth.js';
import { badRequest, normalizeComment, normalizePost } from '../validation.js';

const validId = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
const idOrError = id => {
  if (!validId(id)) throw badRequest('Invalid post ID.');
  return id;
};
const serialize = doc => {
  const post = doc.toObject ? doc.toObject() : doc;
  return { ...post, likeCount: post.likes.length, commentCount: post.comments.length };
};
const authorOf = user => ({ userId: user._id, username: user.username });

const sortFields = { liked: 'likes', discussed: 'comments' };

function encodeCursor(post, sort) {
  return Buffer.from(JSON.stringify([post.createdAt.toISOString(), post._id.toString(), sort, sort === 'latest' ? 0 : post._rank])).toString('base64url');
}
function decodeCursor(value, sort) {
  try {
    if (typeof value !== 'string' || value.length > 300) throw Error();
    const [date, id, order = 'latest', rank = 0] = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const createdAt = new Date(date);
    if (!validId(id) || Number.isNaN(createdAt.getTime()) || order !== sort || !Number.isSafeInteger(rank) || rank < 0) throw Error();
    return { createdAt, id: new mongoose.Types.ObjectId(id), rank };
  } catch { throw badRequest('Invalid feed cursor. Refresh the feed.'); }
}
function afterDate({ createdAt, id }) {
  return [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }];
}

export function postRoutes(secret) {
  const router = Router();
  const auth = requireAuth(secret);
  const writeLimit = rateLimit({
    windowMs: 60 * 1000, limit: 100, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many actions. Wait a moment and try again.' }
  });

  // Keyset pagination keeps scrolling stable when new posts arrive.
  router.get('/', async (req, res) => {
    const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 10) throw badRequest('Feed limit must be 1–10.');
    const sort = req.query.sort === undefined ? 'latest' : req.query.sort;
    if (!['latest', 'liked', 'discussed'].includes(sort)) throw badRequest('Invalid feed sort.');
    const q = req.query.q === undefined ? '' : req.query.q;
    if (typeof q !== 'string' || q.length > 80) throw badRequest('Search must contain at most 80 characters.');
    const query = {};
    if (req.query.author !== undefined) query['author.userId'] = new mongoose.Types.ObjectId(idOrError(req.query.author));
    if (q.trim()) {
      // Treat search terms as literal text, not executable regular expressions.
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const search = new RegExp(escaped, 'i');
      query.$or = [{ text: search }, { 'author.username': search }];
    }
    const cursor = req.query.cursor === undefined ? null : decodeCursor(req.query.cursor, sort);
    let entries;
    if (sort === 'latest') {
      const condition = cursor ? { $and: [query, { $or: afterDate(cursor) }] } : query;
      entries = await Post.find(condition).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean();
    } else {
      // Rank globally using embedded reaction counts; the newest post breaks ties.
      // No new collection or schema change is needed.
      const stages = [
        { $match: query },
        { $addFields: { _rank: { $size: { $ifNull: ['$' + sortFields[sort], []] } } } }
      ];
      if (cursor) stages.push({ $match: { $or: [
        { _rank: { $lt: cursor.rank } },
        { _rank: cursor.rank, $or: afterDate(cursor) }
      ] } });
      stages.push({ $sort: { _rank: -1, createdAt: -1, _id: -1 } }, { $limit: limit + 1 });
      entries = await Post.aggregate(stages).allowDiskUse(true);
    }
    const page = entries.slice(0, limit);
    res.json({
      posts: page.map(({ _rank, ...post }) => serialize(post)),
      nextCursor: entries.length > limit ? encodeCursor(page.at(-1), sort) : null
    });

  });
  router.post('/', auth, writeLimit, async (req, res) => {
    const content = normalizePost(req.body);
    const post = await Post.create({ author: authorOf(req.user), ...content });
    res.status(201).json({ post: serialize(post) });
  });

  // Explicit desired state makes repeating a like request safe and idempotent.
  router.put('/:id/like', auth, writeLimit, async (req, res) => {
    const id = idOrError(req.params.id);
    if (typeof req.body?.liked !== 'boolean') throw badRequest('liked must be true or false.');
    const person = authorOf(req.user);
    const update = req.body.liked ? { $addToSet: { likes: person } } : { $pull: { likes: { userId: person.userId } } };
    const post = await Post.findByIdAndUpdate(id, update, { new: true });
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    res.json({ post: serialize(post) });
  });
  router.post('/:id/comments', auth, writeLimit, async (req, res) => {
    const id = idOrError(req.params.id);
    const text = normalizeComment(req.body);
    // Cap embedded discussion size to keep a post well below MongoDB's document limit.
    const post = await Post.findOneAndUpdate(
      { _id: id, 'comments.999': { $exists: false } },
      { $push: { comments: { ...authorOf(req.user), text, createdAt: new Date() } } },
      { new: true, runValidators: true }
    );
    if (!post) {
      const exists = await Post.exists({ _id: id });
      return res.status(exists ? 409 : 404).json({ message: exists ? 'This discussion has reached its comment limit.' : 'Post not found.' });
    }
    res.status(201).json({ post: serialize(post) });
  });
  return router;
}
