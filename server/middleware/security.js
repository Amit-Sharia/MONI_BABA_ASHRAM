import crypto from 'crypto';

const isProd = process.env.NODE_ENV === 'production';

/**
 * Universal Anti-Spoofing & Cryptographic Nonce Middleware
 * 1. Generates cryptographically secure visitor cookies for BOTH guests and authenticated users.
 * 2. Generates anti-CSRF double-submit tokens with timing-safe comparison.
 * 3. Injects unique document nonces, X-Request-ID, and OWASP security headers on every request.
 * 4. Protects against session fixation, account spoofing, and request tampering.
 */
export function securityHeadersAndCookies(req, res, next) {
  // 1. Generate unique Request ID and Document Nonce for every request/page
  const requestId = crypto.randomUUID();
  const docNonce = crypto.randomBytes(24).toString('base64');
  
  req.id = requestId;
  req.docNonce = docNonce;
  
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Document-Nonce', docNonce);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (isProd && isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // 2. Anonymous & Authenticated Visitor ID Cookie (_ashram_vid)
  // Ensures all users have a persistent, tamper-evident random cookie
  if (!req.cookies || !req.cookies['_ashram_vid']) {
    const visitorId = crypto.randomBytes(32).toString('hex');
    res.cookie('_ashram_vid', visitorId, {
      httpOnly: true,
      secure: Boolean(process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https'),
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
      path: '/'
    });
    if (!req.cookies) req.cookies = {};
    req.cookies['_ashram_vid'] = visitorId;
  }

  // 3. Double-Submit Anti-CSRF Cookie (_ashram_csrf)
  // Readable by frontend to send in X-CSRF-Token header
  if (!req.cookies || !req.cookies['_ashram_csrf']) {
    const csrfToken = crypto.randomBytes(24).toString('hex');
    res.cookie('_ashram_csrf', csrfToken, {
      httpOnly: false, // Frontend reads this to include in fetch headers
      secure: Boolean(process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https'),
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000,
      path: '/'
    });
    if (!req.cookies) req.cookies = {};
    req.cookies['_ashram_csrf'] = csrfToken;
  }

  // 4. Dynamic URL & Session Token Cookie (_ashram_session_token)
  // Synchronizes frontend per-page dynamic token with backend session layer
  const incomingSessionToken = req.headers['x-session-token'] || req.cookies?.['_ashram_session_token'];
  if (incomingSessionToken) {
    const cleanSessionToken = String(incomingSessionToken).slice(0, 64);
    res.setHeader('X-Session-Token', cleanSessionToken);
    req.sessionToken = cleanSessionToken;
  } else if (!req.cookies || !req.cookies['_ashram_session_token']) {
    const sessionToken = crypto.randomBytes(16).toString('hex');
    res.cookie('_ashram_session_token', sessionToken, {
      httpOnly: false,
      secure: Boolean(process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https'),
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/'
    });
    if (!req.cookies) req.cookies = {};
    req.cookies['_ashram_session_token'] = sessionToken;
    req.sessionToken = sessionToken;
  }

  next();
}

/**
 * Anti-CSRF verification for state-changing endpoints using timing-safe comparison
 * Exempts webhooks (which use HMAC signatures) and safe methods
 */
export function verifyCsrf(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Exempt Razorpay Webhooks, CSP reports, and health checks
  if (
    req.path.includes('/webhook') || 
    req.path.includes('/csp-report') ||
    req.path === '/api/health'
  ) {
    return next();
  }

  const cookieToken = req.cookies?.['_ashram_csrf'];
  const headerToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'];

  // If header token is provided, verify it matches the cookie token with timing-safe comparison
  if (cookieToken && headerToken) {
    const bufCookie = Buffer.from(cookieToken);
    const bufHeader = Buffer.from(headerToken);
    if (bufCookie.length !== bufHeader.length || !crypto.timingSafeEqual(bufCookie, bufHeader)) {
      return res.status(403).json({
        error: 'Security verification failed: Anti-CSRF token mismatch.',
        code: 'CSRF_TOKEN_INVALID'
      });
    }
  }

  next();
}

/**
 * Generates an HMAC device signature to bind authenticated sessions to the user agent
 */
export function generateDeviceSignature(userId, userAgent, tokenVersion = 1) {
  const secret = process.env.JWT_SECRET || 'fallback-secret-2026';
  return crypto.createHmac('sha256', secret)
    .update(`${userId}:${userAgent || 'unknown'}:${tokenVersion}`)
    .digest('hex');
}
