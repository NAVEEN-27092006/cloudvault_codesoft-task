import bcrypt from 'bcrypt';
import { z } from 'zod';
import { query, withTransaction } from '../config/database.js';
import { sendPasswordResetOtp } from '../services/email.service.js';
import { generateOtp, hashOtp, MAX_OTP_ATTEMPTS, otpMatches, OTP_LIFETIME_MINUTES } from '../services/otp.service.js';
import { signAccessToken, signResetToken } from '../services/token.service.js';

const PASSWORD_MIN_LENGTH = 8;
const genericRecoveryMessage = 'If an account exists for that email, a verification code has been sent.';

const emailSchema = z.string().trim().email().max(255).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`).max(128);
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: emailSchema,
  password: passwordSchema
});
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
const otpSchema = z.object({ email: emailSchema, otp: z.string().regex(/^\d{6}$/, 'Enter the six-digit code.') });
const resetSchema = z.object({ password: passwordSchema });

function validationError(response, result) {
  return response.status(400).json({ message: result.error.issues[0]?.message ?? 'Invalid request.' });
}

function userPayload(user) {
  return { id: user.id, name: user.name, email: user.email };
}

export async function register(request, response, next) {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed);

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [parsed.data.name, parsed.data.email, passwordHash]
    );
    const user = result.rows[0];
    return response.status(201).json({ user: userPayload(user), token: signAccessToken(user) });
  } catch (error) {
    if (error.code === '23505') return response.status(409).json({ message: 'An account with that email already exists.' });
    return next(error);
  }
}

export async function login(request, response, next) {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed);

  try {
    const result = await query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [parsed.data.email]);
    const user = result.rows[0];
    const passwordMatches = user ? await bcrypt.compare(parsed.data.password, user.password_hash) : false;
    if (!user || !passwordMatches) return response.status(401).json({ message: 'Email or password is incorrect.' });
    return response.json({ user: userPayload(user), token: signAccessToken(user) });
  } catch (error) {
    return next(error);
  }
}

export async function currentUser(request, response, next) {
  try {
    const result = await query('SELECT id, name, email FROM users WHERE id = $1', [request.auth.sub]);
    const user = result.rows[0];
    if (!user) return response.status(401).json({ message: 'Your session is invalid or has expired.' });
    return response.json({ user: userPayload(user) });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPassword(request, response, next) {
  const parsed = emailSchema.safeParse(request.body.email);
  if (!parsed.success) return response.status(200).json({ message: genericRecoveryMessage });

  try {
    const userResult = await query('SELECT id, name, email FROM users WHERE email = $1', [parsed.data]);
    const user = userResult.rows[0];
    if (!user) return response.status(200).json({ message: genericRecoveryMessage });

    const shouldSend = await withTransaction(async (client) => {
      const recent = await client.query(
        "SELECT COUNT(*)::int AS count FROM password_reset_otps WHERE user_id = $1 AND created_at > NOW() - INTERVAL '15 minutes'",
        [user.id]
      );
      if (recent.rows[0].count >= 3) return null;

      await client.query('UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [user.id]);
      const otp = generateOtp();
      await client.query(
        "INSERT INTO password_reset_otps (user_id, otp_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '5 minutes')",
        [user.id, hashOtp(otp)]
      );
      return otp;
    });

    if (!shouldSend) return response.status(200).json({ message: genericRecoveryMessage });

    try {
      await sendPasswordResetOtp({ email: user.email, name: user.name, otp: shouldSend });
    } catch (mailError) {
      // The generic response is retained to avoid account enumeration. The undelivered code is disabled.
      console.error('Could not send password-reset email:', mailError);
      await query('UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [user.id]);
    }
    return response.status(200).json({ message: genericRecoveryMessage });
  } catch (error) {
    return next(error);
  }
}

export async function verifyOtp(request, response, next) {
  const parsed = otpSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed);

  try {
    const resetToken = await withTransaction(async (client) => {
      const userResult = await client.query('SELECT id FROM users WHERE email = $1', [parsed.data.email]);
      const user = userResult.rows[0];
      if (!user) return null;

      const otpResult = await client.query(
        'SELECT id, otp_hash, expires_at, verified_at, used_at, attempt_count FROM password_reset_otps WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1 FOR UPDATE',
        [user.id]
      );
      const record = otpResult.rows[0];
      const valid = record
        && !record.used_at
        && !record.verified_at
        && new Date(record.expires_at) > new Date()
        && record.attempt_count < MAX_OTP_ATTEMPTS
        && otpMatches(parsed.data.otp, record.otp_hash);

      if (!valid) {
        if (record && !record.used_at && !record.verified_at) {
          await client.query('UPDATE password_reset_otps SET attempt_count = attempt_count + 1 WHERE id = $1', [record.id]);
        }
        return null;
      }

      await client.query('UPDATE password_reset_otps SET verified_at = NOW() WHERE id = $1', [record.id]);
      return signResetToken({ userId: user.id, otpId: record.id });
    });

    if (!resetToken) return response.status(400).json({ message: 'That code is invalid or expired. Request a new code and try again.' });
    return response.json({ resetToken, expiresInSeconds: 600 });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(request, response, next) {
  const parsed = resetSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed);

  try {
    const updated = await withTransaction(async (client) => {
      const recordResult = await client.query(
        'SELECT id, user_id, verified_at, used_at FROM password_reset_otps WHERE id = $1 FOR UPDATE',
        [request.resetAuthorization.otpId]
      );
      const record = recordResult.rows[0];
      if (!record || String(record.user_id) !== String(request.resetAuthorization.sub) || !record.verified_at || record.used_at) return false;

      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, record.user_id]);
      await client.query('UPDATE password_reset_otps SET used_at = NOW() WHERE id = $1', [record.id]);
      return true;
    });

    if (!updated) return response.status(400).json({ message: 'This reset request is no longer valid. Request a new code.' });
    return response.json({ message: 'Your password has been reset. You can now log in.' });
  } catch (error) {
    return next(error);
  }
}

export { OTP_LIFETIME_MINUTES };

