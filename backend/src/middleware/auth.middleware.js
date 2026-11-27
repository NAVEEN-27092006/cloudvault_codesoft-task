import { verifyAccessToken, verifyResetToken } from '../services/token.service.js';

function bearerToken(request) {
  const [scheme, token] = request.get('authorization')?.split(' ') ?? [];
  return scheme === 'Bearer' && token ? token : null;
}

export function requireAuthentication(request, response, next) {
  const token = bearerToken(request);
  if (!token) return response.status(401).json({ message: 'Authentication is required.' });

  try {
    const payload = verifyAccessToken(token);
    if (payload.purpose !== 'access') throw new Error('Wrong token purpose');
    request.auth = payload;
    next();
  } catch {
    response.status(401).json({ message: 'Your session is invalid or has expired.' });
  }
}

export function requireResetAuthorization(request, response, next) {
  const token = bearerToken(request);
  if (!token) return response.status(401).json({ message: 'Password reset authorization is required.' });

  try {
    const payload = verifyResetToken(token);
    if (payload.purpose !== 'password-reset') throw new Error('Wrong token purpose');
    request.resetAuthorization = payload;
    next();
  } catch {
    response.status(401).json({ message: 'Your password reset link has expired. Request a new code.' });
  }
}

