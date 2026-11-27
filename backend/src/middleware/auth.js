import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

export async function authenticate(req, _res, next) {
  try {
    const value = req.get('authorization') || '';
    if (!value.startsWith('Bearer ')) return next(Object.assign(new Error('Bearer token required'), { statusCode: 401 }));
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return next(Object.assign(new Error('Server authentication is not configured'), { statusCode: 500 }));
    let payload;
    try { payload = jwt.verify(value.slice(7), process.env.JWT_SECRET, { issuer: 'smart-parking-api' }); }
    catch { return next(Object.assign(new Error('Invalid or expired token'), { statusCode: 401 })); }
    const [rows] = await pool.execute(
      `SELECT u.user_id, u.role_id, u.account_status, r.role_name
       FROM users u JOIN roles r ON r.role_id = u.role_id WHERE u.user_id = ?`, [payload.sub]
    );
    if (!rows.length || rows[0].account_status !== 'active') return next(Object.assign(new Error('Account is unavailable'), { statusCode: 401 }));
    req.user = { userId: rows[0].user_id, roleId: rows[0].role_id, role: rows[0].role_name };
    next();
  } catch (error) { next(error); }
}

export function allowRoles(...roles) {
  return (req, _res, next) => roles.includes(req.user?.role)
    ? next()
    : next(Object.assign(new Error('Insufficient role permissions'), { statusCode: 403 }));
}
