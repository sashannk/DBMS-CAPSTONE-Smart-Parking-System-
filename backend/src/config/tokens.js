import jwt from 'jsonwebtoken';

export function signUser(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw Object.assign(new Error('JWT_SECRET must be configured with at least 32 characters'), { statusCode: 500 });
  }
  return jwt.sign({ sub: String(user.user_id), role: user.role_name }, process.env.JWT_SECRET, { expiresIn: '8h', issuer: 'smart-parking-api' });
}
