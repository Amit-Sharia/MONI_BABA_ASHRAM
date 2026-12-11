import backgroundQueue from './services/backgroundQueue.js';
import dotenv from 'dotenv';
dotenv.config();

import db from './db.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { securityHeadersAndCookies, verifyCsrf } from './middleware/security.js';
import authRoutes from './routes/auth.js';
import donationsRoutes from './routes/donations.js';
import galleryRoutes from './routes/gallery.js';
import locationsRoutes from './routes/locations.js';
import volunteerRoutes from './routes/volunteer.js';
import registrationsRoutes from './routes/registrations.js';
import contactRoutes from './routes/contact.js';
import newsletterRoutes from './routes/newsletter.js';
import eventsRoutes from './routes/events.js';
import mediaSubmissionsRoutes from './routes/mediaSubmissions.js';
import reviewsRoutes from './routes/reviews.js';
import mealSponsorshipRoutes from './routes/mealSponsorship.js';
import elderHealthRoutes from './routes/elderHealth.js';
import { videoWorker } from './queues/videoQueue.js';
import pinoHttp from 'pino-http';
import { logger } from './utils/logger.js';
import { initAutomatedBackups } from './services/backupService.js';
import { initMediaCleanupService } from './services/mediaCleanupService.js';
import { microCache, invalidateCache } from './middleware/cache.js';
import { priorityQueueMiddleware, getQueueTelemetry } from './middleware/queue.js';

// ─── Startup Environment Variable Validation ──────────────────────────────
const isProd = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET) {
  console.error('\n❌ FATAL CONFIG ERROR: Missing JWT_SECRET environment variable. This is required in all environments.');
  console.error('   Generate one with: openssl rand -hex 32\n');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (isProd) {
  if (!process.env.DB_PATH) {
    process.env.DB_PATH = path.join(__dirname, 'db.sqlite');
  }
  if (!process.env.UPLOADS_DIR) {
    process.env.UPLOADS_DIR = path.join(__dirname, 'uploads');
  }

  if (!process.env.ALLOWED_ORIGIN) {
    console.warn('⚠️  Warning: ALLOWED_ORIGIN not set in production. CORS will fall back to default origins.');
  }
}
const app = express();
app.disable('x-powered-by');
// ─── Optional Sentry Error Monitoring ──────────────────────────────────────
if (process.env.SENTRY_DSN) {
  import('@sentry/node').then(Sentry => {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'production',
      tracesSampleRate: 0.2,
    });
    console.log('[Sentry] Backend error monitoring initialized.');
  }).catch(err => console.warn('[Sentry] Initialization failed:', err.message));
}

// Railway/Vercel terminate TLS upstream — needed so req.protocol/host and req.ip are real
app.set('trust proxy', 1);
app.set('etag', false);
app.use(pinoHttp({
  logger,
  autoLogging: isProd,
  redact: [
    'req.body.password',
    'req.body.donorPhone',
    'req.body.donor_phone',
    'req.body.donorEmail',
    'req.body.donor_email',
    'req.body.donorPan',
    'req.body.donor_pan',
    'req.body.pan',
    'req.body.pan_number',
    'req.body.phone',
    'req.body.guardian_phone',
    'req.body.guardian_email',
    'req.body.submitter_phone',
    'req.body.submitter_email',
    'req.body.token',
    'req.body.reset_token',
    'req.headers.authorization',
    'req.headers["x-webhook-secret"]',
    'req.headers["x-razorpay-signature"]',
  ],
}));

// ─── Port & Host (Railway assigns PORT dynamically) ───────────────────────
const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '0.0.0.0';

// ─── Persistent Storage Paths (all from environment) ─────────────────────
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');

// Ensure uploads directory exists on startup (cloud volume safety)
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Security Middleware
const _isDev = !isProd;
const _devCspOrigins = ["http://localhost:4000", "http://localhost:4000/uploads", "http://localhost:5173", "http://localhost:5174"];
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: null,
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", ...(_isDev ? ["'unsafe-inline'", "'unsafe-eval'"] : []), "https://accounts.google.com", "https://www.google.com/recaptcha/", "https://www.gstatic.com/recaptcha/", "https://checkout.razorpay.com", "https://cdn.razorpay.com", "https://*.razorpay.com", "https://*.razorpay.in", "https://maps.googleapis.com", "https://static.cloudflareinsights.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://api.qrserver.com", "https://images.unsplash.com", "https://*.unsplash.com", "https://i.ytimg.com", "https://img.youtube.com", "https://*.googleusercontent.com", "https://*.google.com", "https://mt0.google.com", "https://mt1.google.com", "https://mt2.google.com", "https://mt3.google.com", "https://*.razorpay.com", "https://*.razorpay.in", "https://*.tile.openstreetmap.org", "https://tile.openstreetmap.org", "https://*.openstreetmap.org", "https://*.basemaps.cartocdn.com", "https://*.cartocdn.com", "https://server.arcgisonline.com", "https://*.arcgisonline.com", "https://*.tile.openstreetmap.fr", "https://tile.openstreetmap.fr", ...(_isDev ? _devCspOrigins : [])],
      mediaSrc: ["'self'", "blob:", "https://commondatastorage.googleapis.com", ...(_isDev ? ["http://localhost:4000", "http://localhost:4000/uploads", "http://localhost:5173"] : [])],
      connectSrc: ["'self'", "https://www.google.com/recaptcha/", "https://api.razorpay.com", "https://lumberjack.razorpay.com", "https://*.razorpay.com", "https://*.razorpay.in", "https://maps.googleapis.com", "https://*.tile.openstreetmap.org", "https://*.basemaps.cartocdn.com", "https://nominatim.openstreetmap.org", "https://photon.komoot.io", "https://server.arcgisonline.com", "https://*.arcgisonline.com", "https://*.tile.openstreetmap.fr", "https://*.sentry.io", "https://*.ingest.de.sentry.io", "https://*.ingest.sentry.io", ...(_isDev ? ["ws://localhost:5173", "ws://localhost:5174", "http://localhost:4000", "http://localhost:4000/api"] : [])],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      workerSrc: ["'self'", "blob:"],
      frameAncestors: ["'self'"],
      frameSrc: ["'self'", "https://accounts.google.com", "https://api.razorpay.com", "https://checkout.razorpay.com", "https://*.razorpay.com", "https://*.razorpay.in", "https://www.google.com", "https://*.google.com", "https://maps.google.com", "https://www.youtube-nocookie.com", "https://www.youtube.com", "https://recaptcha.google.com"],
      reportUri: ['/api/csp-report'],
    }
  }
}));

// Global Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 1000 : 5000,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Stricter rate limits on public form POST endpoints
const formLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 10 : 200,
  skip: () => process.env.NODE_ENV !== 'production',
  message: 'Too many form submissions. Please wait a moment before trying again.',
  standardHeaders: true,
  legacyHeaders: false,
});

function postLimiter(path, limiter) {
  app.use(path, (req, res, next) => {
    if (req.method === 'POST') return limiter(req, res, next);
    next();
  });
}
postLimiter('/api/donations/create', formLimiter);
postLimiter('/api/donations/razorpay/create-order', formLimiter);
postLimiter('/api/payment/razorpay/create-order', formLimiter);
postLimiter('/api/create-order', formLimiter);
postLimiter('/api/payment/create-order', formLimiter);
postLimiter('/api/contact', formLimiter);
postLimiter('/api/volunteer', formLimiter);
postLimiter('/api/auth/login', formLimiter);
postLimiter('/api/auth/register', formLimiter);
postLimiter('/api/newsletter/subscribe', formLimiter);

// Compression middleware
app.use(compression());

// ─── CORS from environment (comma-separated) ─────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGIN
  ? process.env.ALLOWED_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(securityHeadersAndCookies);
app.use('/api', verifyCsrf);
// Adaptive Priority Concurrency & Request Buffer Queue
app.use('/api', priorityQueueMiddleware);

// Serve RFC 9116 security.txt
app.use('/.well-known', express.static(path.join(__dirname, '..', 'public', '.well-known')));

// Serve uploaded files from UPLOADS_DIR
app.use('/uploads', express.static(UPLOADS_DIR, {
  // Cache-Control is set per-file below (send() would otherwise override it)
  setHeaders: (res, filePath) => {
    // HLS: correct MIME types (players reject mismatches); manifests always revalidate
    if (filePath.endsWith('.m3u8')) {
      res.set('Content-Type', 'application/vnd.apple.mpegurl');
      res.set('Cache-Control', 'no-cache');
    } else if (filePath.endsWith('.ts')) {
      res.set('Content-Type', 'video/mp2t');
      res.set('Cache-Control', 'public, max-age=2592000, immutable');
    } else {
      res.set('Cache-Control', 'public, max-age=604800, immutable');
    }
  },
}));


// Health check
app.get('/api/health', (req, res) => {
  try {
    const check = db.prepare('SELECT 1 as alive').get();
    res.json({
      status: 'ok',
      db: check.alive === 1 ? 'connected' : 'error',
      queue: getQueueTelemetry(),
      backgroundQueue: backgroundQueue.getStats(),
      commit: 'live-prod',
      serverPid: process.pid,
      uptimeSeconds: Math.floor(process.uptime()),
      time: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', db: err.message, time: new Date().toISOString() });
  }
});

// Public stats endpoint
app.get('/api/stats', microCache(60, 'stats'), (req, res) => {
  try {
    const approvedResidents = db.prepare("SELECT COUNT(*) as c FROM registrations WHERE status = 'approved'").get().c;
    const residentCount = approvedResidents > 0 ? approvedResidents : 80;

    const verifiedTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM donations WHERE status = 'verified'").get().total;
    const donationCount = db.prepare("SELECT COUNT(*) as c FROM donations WHERE status = 'verified'").get().c;
    const volunteerCount = db.prepare('SELECT COUNT(*) as c FROM volunteers').get().c;
    const eventCount = db.prepare('SELECT COUNT(*) as c FROM events').get().c;
    res.json({
      residents: residentCount,
      residentsSource: approvedResidents > 0 ? 'live' : 'historical_baseline',
      totalDonationAmount: verifiedTotal,
      donationCount,
      volunteerCount,
      eventCount,
      yearsOfService: 21,
    });
  } catch (err) {
    res.status(500).json({ error: isProd ? 'Internal server error' : err.message });
  }
});

// CSP violation reporting endpoint
app.post('/api/csp-report', express.json({ type: ['application/json', 'application/csp-report'] }), (req, res) => {
  logger.warn({ cspViolation: req.body }, '[CSP Violation Reported]');
  res.status(204).end();
});

// Admin Cache-Control & anti-indexing headers
app.use(['/api/admin', '/api/auth/users', '/api/auth/audit-logs', '/api/auth/db-backup'], (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// Admin, Authenticated & Fresh Query No-Cache Guard (Zero Latency Sync)
app.use('/api', (req, res, next) => {
  if (
    req.originalUrl?.includes('/admin') ||
    req.originalUrl?.includes('/submissions') ||
    Boolean(req.headers.authorization) ||
    Boolean(req.query?._t)
  ) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
  }
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationsRoutes);
app.use('/api/donation', donationsRoutes);
app.use('/api/payment', donationsRoutes);
app.use('/api/gallery', microCache(120, 'gallery'), galleryRoutes);
app.use('/api/admin/gallery', galleryRoutes);
app.get('/api/queue-status', (req, res) => res.json(backgroundQueue.getStats()));
app.use('/api/locations', microCache(120, 'locations'), locationsRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/registrations', registrationsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/events', microCache(60, 'events'), eventsRoutes);
app.use('/api/donations', donationsRoutes);
app.use('/api/admin/donations', donationsRoutes);
app.use('/api/media-submissions', mediaSubmissionsRoutes);
app.use('/api/admin/media-submissions', mediaSubmissionsRoutes);
app.use('/api/reviews', microCache(60, 'reviews'), reviewsRoutes);
app.use(['/api/meals', '/api/annadaan', '/api/admin/meals', '/api/admin/annadaan'], mealSponsorshipRoutes);
app.use(['/api/admin/elder-health', '/api/elder-health', '/api/elders/health'], elderHealthRoutes);
app.use('/api', donationsRoutes);

// ─── Serve Frontend (Production SPA) ───────────────────────────────────────
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, {
    maxAge: '1y',
    immutable: true,
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.set('Cache-Control', 'no-cache, must-revalidate');
      }
    }
  }));
  app.get('{*path}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
  console.log('[Server] Serving production frontend from /dist');
}

// 404
app.use((req, res) => res.status(404).json({ error: `Route ${req.path} not found` }));

// Error handler
app.use((err, req, res, next) => {
  if (process.env.SENTRY_DSN) {
    import('@sentry/node').then(Sentry => Sentry.captureException(err)).catch(() => {});
  }
  console.error('[Server Error]', err.stack || err.message);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(!isProd ? { stack: err.stack } : {})
  });
});


const server = app.listen(PORT, HOST, () => {
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  console.log(`\n🏛  Vriddhanand Ashram API running on http://${HOST}:${PORT}`);
  if (isProd) {
    console.log(`📁  DB_PATH: ${process.env.DB_PATH}`);
    console.log(`📁  UPLOADS_DIR: ${UPLOADS_DIR}`);
    console.log(`🌐  CORS origins: ${allowedOrigins.join(', ')}`);
  }
  console.log(`📁  Uploads served at /uploads\n`);
  initAutomatedBackups();
  initMediaCleanupService();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ [Server Error] Port ${PORT} is already in use by another process.`);
    console.error(`   Free port ${PORT} by running: fuser -k ${PORT}/tcp or npx kill-port ${PORT}\n`);
    process.exit(1);
  }
  console.error('\n❌ [Server Error]', err);
  process.exit(1);
});

// Graceful Shutdown
function shutdown(signal) {
  console.log(`\n[Server Shutdown] Received ${signal}. Closing HTTP server, worker queue, and SQLite database cleanly...`);
  
  if (videoWorker && typeof videoWorker.close === 'function') {
    videoWorker.close().catch(err => console.error('Error closing video queue worker:', err));
  }

  server.close(() => {
    try {
      db.close();
      console.log('[Server Shutdown] SQLite database connection closed cleanly.');
    } catch (err) {
      console.error('[Server Shutdown Error]', err.message);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[Server Shutdown] Forced termination after timeout.');
    process.exit(1);
  }, 5000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Prevent unhandled rejections from crashing the process in production
process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception Guard]:', err?.stack || err?.message || err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection Guard]:', reason?.stack || reason?.message || reason);
});
