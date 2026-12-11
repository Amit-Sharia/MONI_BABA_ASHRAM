function extractRawToken(req) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  if (header && header.includes(".")) return header;
  const cookieToken = req.cookies?.va_token || req.cookies?.token;
  if (cookieToken && cookieToken.includes(".")) return cookieToken;
  return null;
}
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from '../db.js';

if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET environment variable is missing!');
  process.exit(1);
}

export const requireAuth = (req, res, next) => {
  const token = extractRawToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    const dbUser = db.prepare('SELECT id, email, role, token_version FROM users WHERE id = ?').get(decoded.id);
    if (!dbUser) {
      return res.status(401).json({ error: 'User account not found or deactivated' });
    }

    if (decoded.token_version && dbUser.token_version && dbUser.token_version !== decoded.token_version) {
      return res.status(401).json({ error: 'Session invalidated due to password change. Please log in again.' });
    }

    // Anti-Account-Spoofing: If device signature cookie is present, verify against user & device with timing-safe comparison
    const deviceSigCookie = req.cookies?.['_ashram_device_sig'];
    if (deviceSigCookie) {
      const expectedSig = crypto.createHmac('sha256', process.env.JWT_SECRET)
        .update(`${dbUser.id}:${req.headers['user-agent'] || 'unknown'}:${dbUser.token_version || 1}`)
        .digest('hex');
      const bufCookie = Buffer.from(deviceSigCookie);
      const bufExpected = Buffer.from(expectedSig);
      if (bufCookie.length !== bufExpected.length || !crypto.timingSafeEqual(bufCookie, bufExpected)) {
        return res.status(401).json({ error: 'Anti-spoofing alert: Device signature mismatch. Please log in again.' });
      }
    }

    req.user = { ...decoded, role: dbUser.role, email: dbUser.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const requireAdmin = (req, res, next) => {
  const token = extractRawToken(req);
  if (!token) {
    return res.status(401).json({ error: "Admin authentication required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    const dbUser = db.prepare('SELECT id, email, role, token_version FROM users WHERE id = ?').get(decoded.id);
    if (!dbUser || dbUser.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    if (decoded.token_version && dbUser.token_version && dbUser.token_version !== decoded.token_version) {
      return res.status(401).json({ error: 'Admin session invalidated due to password change. Please log in again.' });
    }

    // Anti-Account-Spoofing check for Admin
    const deviceSigCookie = req.cookies?.['_ashram_device_sig'];
    if (deviceSigCookie) {
      const expectedSig = crypto.createHmac('sha256', process.env.JWT_SECRET)
        .update(`${dbUser.id}:${req.headers['user-agent'] || 'unknown'}:${dbUser.token_version || 1}`)
        .digest('hex');
      const bufCookie = Buffer.from(deviceSigCookie);
      const bufExpected = Buffer.from(expectedSig);
      if (bufCookie.length !== bufExpected.length || !crypto.timingSafeEqual(bufCookie, bufExpected)) {
        return res.status(401).json({ error: 'Admin anti-spoofing alert: Device signature mismatch.' });
      }
    }

    req.user = { ...decoded, role: dbUser.role, email: dbUser.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired admin token' });
  }
};

export const optionalAuth = (req, res, next) => {
  const token = extractRawToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {}
  }
  next();
};
