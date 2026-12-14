import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { roleOf, findAdmin } from '../roles.js';

export default async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Account not found.' });
    req.user = { id: payload.sub, name: user.name };
    req.isAdmin = roleOf(user) === 'admin';
    const admin = req.isAdmin ? user : await findAdmin();
    if (!admin && req.baseUrl !== '/api/auth') return res.status(503).json({ message: 'The store is not set up yet.' });
    req.storeId = admin?._id;
    next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}
