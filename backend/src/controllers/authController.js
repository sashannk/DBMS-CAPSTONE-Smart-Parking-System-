import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import { signUser } from '../config/tokens.js';

const safeUser = ({ user_id, full_name, email, phone, account_status, role_name, created_at }) => ({ user_id, full_name, email, phone, account_status, role: role_name, created_at });

export async function register(req, res, next) {
  try {
    const { full_name, email, password, phone } = req.body || {};
    if (typeof full_name !== 'string' || full_name.trim().length < 2 || full_name.length > 120) throw Object.assign(new Error('full_name must be 2 to 120 characters'), { statusCode: 400 });
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error('A valid email is required'), { statusCode: 400 });
    if (typeof password !== 'string' || password.length < 10 || password.length > 72) throw Object.assign(new Error('password must be 10 to 72 characters'), { statusCode: 400 });
    if (phone != null && (typeof phone !== 'string' || phone.length > 30)) throw Object.assign(new Error('phone must be at most 30 characters'), { statusCode: 400 });
    const [roles] = await pool.execute('SELECT role_id FROM roles WHERE role_name = ?', ['customer']);
    if (!roles.length) throw Object.assign(new Error('The customer role is not configured in the database'), { statusCode: 500 });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone) VALUES (?, ?, ?, ?, ?)`,
      [roles[0].role_id, full_name.trim(), email.trim().toLowerCase(), hash, phone || null]
    );
    const [rows] = await pool.execute(
      `SELECT u.user_id,u.full_name,u.email,u.phone,u.account_status,u.created_at,r.role_name
       FROM users u JOIN roles r ON r.role_id=u.role_id WHERE u.user_id=?`, [result.insertId]
    );
    const user = safeUser(rows[0]);
    res.status(201).json({ user, token: signUser({ ...rows[0], role_name: rows[0].role_name }) });
  } catch (error) { next(error); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') throw Object.assign(new Error('email and password are required'), { statusCode: 400 });
    const [rows] = await pool.execute(
      `SELECT u.user_id,u.full_name,u.email,u.phone,u.account_status,u.password_hash,u.created_at,r.role_name
       FROM users u JOIN roles r ON r.role_id=u.role_id WHERE u.email=?`, [email.trim().toLowerCase()]
    );
    const row = rows[0];
    const valid = row && await bcrypt.compare(password, row.password_hash);
    if (!valid || row.account_status !== 'active') throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
    res.json({ user: safeUser(row), token: signUser(row) });
  } catch (error) { next(error); }
}
