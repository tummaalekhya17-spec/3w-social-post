import jwt from 'jsonwebtoken';
import { User } from './models/User.js';

export function publicUser(user) {
  return { id: user._id.toString(), username: user.username, email: user.email };
}
export function issueToken(user, secret) {
  return jwt.sign({ sub: user._id.toString() }, secret, { expiresIn: '7d', algorithm: 'HS256' });
}
export function requireAuth(secret) {
  return async (req, res, next) => {
    const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return res.status(401).json({ message: 'Please log in first.' });
    let payload;
    try { payload = jwt.verify(token, secret, { algorithms: ['HS256'] }); }
    catch { return res.status(401).json({ message: 'Your session expired. Please log in again.' }); }
    const user = typeof payload.sub === 'string' && /^[a-f\d]{24}$/i.test(payload.sub)
      ? await User.findById(payload.sub) : null;
    if (!user) return res.status(401).json({ message: 'Account not found. Please log in again.' });
    req.user = user;
    next();
  };
}
