import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, purpose: 'access' },
    env.JWT_SECRET,
    { expiresIn: '1h', issuer: 'cloudvault' }
  );
}

export function signResetToken({ userId, otpId }) {
  return jwt.sign(
    { sub: String(userId), otpId: String(otpId), purpose: 'password-reset' },
    env.RESET_TOKEN_SECRET,
    { expiresIn: '10m', issuer: 'cloudvault' }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { issuer: 'cloudvault' });
}

export function verifyResetToken(token) {
  return jwt.verify(token, env.RESET_TOKEN_SECRET, { issuer: 'cloudvault' });
}

