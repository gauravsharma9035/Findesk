import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';

const SECRET = process.env.SECRET;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const verifyToken = async (token) => {
  // Try custom JWT first
  try {
    const decoded = jwt.verify(token, SECRET);
    if (decoded?.id) {
      return decoded.id;
    }
  } catch {
    // Fall through to Google ID token verification
  }

  // Verify Google ID token signature & audience
  const ticket = await googleClient.verifyIdToken({
    idToken: token,
    audience: GOOGLE_CLIENT_ID || undefined,
  });
  const payload = ticket.getPayload();
  if (!payload?.sub) {
    throw new Error('Invalid Google token payload');
  }
  return payload.sub;
};

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    req.userId = await verifyToken(token);
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        req.userId = await verifyToken(token);
      }
    }
  } catch {
    // Ignore invalid optional token; route will check shareToken
  }
  return next();
};

export default auth;
