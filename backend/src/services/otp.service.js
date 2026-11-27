import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const OTP_LIFETIME_MINUTES = 5;
export const MAX_OTP_ATTEMPTS = 5;

export function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(otp) {
  return crypto.createHash('sha256').update(`${otp}:${env.OTP_PEPPER}`).digest('hex');
}

export function otpMatches(otp, storedHash) {
  const supplied = Buffer.from(hashOtp(otp), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

