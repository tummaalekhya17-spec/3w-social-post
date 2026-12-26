import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { User } from '../models/User.js';
import { issueToken, publicUser, requireAuth } from '../auth.js';
import { normalizeSignup } from '../validation.js';

export function authRoutes(secret) {
  const router = Router();
  const limit = rateLimit({
    windowMs: 10 * 60 * 1000, limit: 50, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' }
  });

  router.post('/signup', limit, async (req, res) => {
    const { username, email, password } = normalizeSignup(req.body);
    try {
      const user = await User.create({ username, email, passwordHash: await bcrypt.hash(password, 12) });
      res.status(201).json({ user: publicUser(user), message: 'Account created. You can now log in.' });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: 'That email or username is already registered.' });
      throw err;
    }
  });
  router.post('/login', limit, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    if (!email || email.length > 254 || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ message: 'Enter your email and password.' });
    }
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    res.json({ token: issueToken(user, secret), user: publicUser(user) });
  });
  router.get('/me', requireAuth(secret), (req, res) => res.json({ user: publicUser(req.user) }));
  return router;
}
