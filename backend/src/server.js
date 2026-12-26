import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Post } from './models/Post.js';

const { MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN = 'http://localhost:5173', PORT = 5000, NODE_ENV } = process.env;
try {
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in the backend environment.');
  const app = createApp({
    jwtSecret: JWT_SECRET,
    allowedOrigins: CLIENT_ORIGIN.split(',').map(value => value.trim()).filter(Boolean),
    trustProxy: NODE_ENV === 'production'
  });
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([User.init(), Post.init()]);
  const server = app.listen(Number(PORT), '0.0.0.0', () => console.log('API listening on port ' + PORT));
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  });
} catch (err) {
  console.error('Server startup failed:', err.name, err.message.replace(/mongodb(?:\+srv)?:\/\/\S+/g, '[connection string hidden]'));
  process.exit(1);
}
