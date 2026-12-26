import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { authRoutes } from './routes/auth.js';
import { postRoutes } from './routes/posts.js';

export function createApp({ jwtSecret, allowedOrigins = [], trustProxy = false } = {}) {
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
  const app = express();
  app.set('trust proxy', trustProxy ? 1 : false);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) { callback(null, !origin || allowedOrigins.includes(origin)); },
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(express.json({ limit: '4mb' }));
  app.get('/api/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'database unavailable' });
  });
  app.use('/api/auth', authRoutes(jwtSecret));
  app.use('/api/posts', postRoutes(jwtSecret));
  app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large. Choose a smaller image.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Invalid data.' });
    if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
    console.error(err.name, err.code || '');
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
