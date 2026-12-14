import User from './models/User.js';

// The admin is the account whose email matches ADMIN_EMAIL in server/.env.
export const adminEmail = () => String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
export const roleOf = (user) => (user.email === adminEmail() ? 'admin' : 'user');
export const findAdmin = () => User.findOne({ email: adminEmail() });

export function requireAdmin(req, res, next) {
  if (!req.isAdmin) return res.status(403).json({ message: 'Admin access only.' });
  next();
}
