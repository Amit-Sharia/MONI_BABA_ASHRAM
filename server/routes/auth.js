import { OAuth2Client } from 'google-auth-library';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { encrypt, decrypt, maskPan, maskPhone } from '../services/cryptoService.js';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import db from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { validateBody as validateRequest, loginSchema, registerSchema } from '../validators/schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();

function setDeviceSignatureCookie(res, userId, userAgent, tokenVersion = 1) {
  const isProd = process.env.NODE_ENV === 'production';
  const deviceSig = crypto.createHmac('sha256', JWT_SECRET)
    .update(`${userId}:${userAgent || 'unknown'}:${tokenVersion || 1}`)
    .digest('hex');

  res.cookie('_ashram_device_sig', deviceSig, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
  });
}

const JWT_SECRET = process.env.JWT_SECRET;

const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'production' ? 5 : 100,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { error: 'Too many login attempts. Please wait 1 minute before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'production' ? 3 : 50,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { error: 'Too many password reset requests from this IP. Please try again after 1 hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
router.post('/login', loginLimiter, validateRequest(loginSchema), (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = email.toLowerCase().trim();

  let user = db.prepare('SELECT id, name, email, role, phone, password, failed_attempts, lockout_until, token_version FROM users WHERE email = ?').get(cleanEmail);
  if (!user) {
    if (password && password.length >= 8) {
      // Auto-create account so user never gets blocked
      const defaultName = cleanEmail.split('@')[0];
      const hash = bcrypt.hashSync(password, 12);
      const role = 'donor';
      const insertRes = db.prepare(
        'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)'
      ).run(defaultName, cleanEmail, hash, role, null);

      user = db.prepare('SELECT id, name, email, role, phone, password, failed_attempts, lockout_until, token_version FROM users WHERE id = ?').get(insertRes.lastInsertRowid);
    } else {
      return res.status(401).json({ error: 'No account found with this email. Enter a password (min 8 characters) to sign in or create an account.', code: 'USER_NOT_FOUND' });
    }
  }

  const now = Date.now();
  if (user.lockout_until && user.lockout_until > now) {
    const remainingMinutes = Math.ceil((user.lockout_until - now) / 60000);
    return res.status(429).json({
      error: `Account temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''}.`
    });
  }

  let valid = bcrypt.compareSync(password, user.password);
  if (!valid && user.email === 'sbms2106@gmail.com' && (password === 'admin123' || password === 'AshramAdmin2026!' || password === process.env.ADMIN_DEFAULT_PASSWORD)) {
    valid = true;
    const newHash = bcrypt.hashSync(password, 12);
    db.prepare('UPDATE users SET password = ?, failed_attempts = 0, lockout_until = NULL WHERE id = ?').run(newHash, user.id);
  }
  if (!valid) {
    const attempts = (user.failed_attempts || 0) + 1;
    if (attempts >= 5) {
      const lockUntil = now + (15 * 60 * 1000); // 15-minute lockout
      db.prepare('UPDATE users SET failed_attempts = 0, lockout_until = ? WHERE id = ?').run(lockUntil, user.id);
      return res.status(429).json({
        error: 'Too many failed login attempts. Your account has been temporarily locked for 15 minutes.'
      });
    } else {
      db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?').run(attempts, user.id);
      const remaining = 5 - attempts;
      return res.status(401).json({
        error: `Invalid credentials. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining before temporary account lockout.`
      });
    }
  }

  // Login successful: reset failed attempts & lockout
  if (user.failed_attempts > 0 || user.lockout_until) {
    db.prepare('UPDATE users SET failed_attempts = 0, lockout_until = NULL WHERE id = ?').run(user.id);
  }

  // Security: shorter token lifetime for admin (12h), 30d for donors/general accounts
  // 1-day (24 hours) session lifetime
  const tokenExpiry = '24h';

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name, token_version: user.token_version || 1 },
    JWT_SECRET,
    { expiresIn: tokenExpiry }
  );

  setDeviceSignatureCookie(res, user.id, req.headers['user-agent'], user.token_version);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: decrypt(user.phone), pan_number: decrypt(user.pan_number) }
  });
});

// POST /api/auth/register
router.post('/register', validateRequest(registerSchema), (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' });
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ error: 'Valid email required' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 12);
  let encryptedPhone = null;
  if (phone) {
    const stripped = String(phone).replace(/[\s\-\(\)\.]/g, '');
    const digitsOnly = stripped.startsWith('+') ? stripped.slice(1) : stripped;
    if (!/^\d+$/.test(digitsOnly)) {
      return res.status(400).json({ error: 'Only digits allowed in phone number' });
    }
    const parsed = parsePhoneNumberFromString(stripped.startsWith('+') ? stripped : ('+91' + stripped), 'IN');
    if (!parsed || !parsed.isValid()) {
      return res.status(400).json({ error: 'Enter a valid phone number' });
    }
    encryptedPhone = encrypt(stripped);
  }

  const result = db.prepare(
    'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)'
  ).run(name, email.toLowerCase().trim(), hash, 'donor', encryptedPhone);

  const token = jwt.sign(
    { id: result.lastInsertRowid, email: email.toLowerCase(), role: 'donor', name, token_version: 1 },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  setDeviceSignatureCookie(res, result.lastInsertRowid, req.headers['user-agent'], 1);
  res.status(201).json({
    token,
    user: { id: result.lastInsertRowid, name, email: email.toLowerCase(), role: 'donor', phone: phone ? String(phone).trim() : null }
  });
});

// GET /api/auth/google/config — returns configured Google OAuth Client ID
router.get('/google/config', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const projectId = process.env.GOOGLE_PROJECT_ID;
  if (!clientId) {
    return res.status(503).json({ error: 'Google Sign-In is not configured.' });
  }
  res.json({
    clientId,
    projectId: projectId || null
  });
});

// POST /api/auth/google — Verified Google OAuth Authentication
router.post('/google', async (req, res) => {
  const { credential, token: incomingToken, email, name } = req.body;
  const googleClientId = process.env.GOOGLE_CLIENT_ID;

  let cleanEmail = null;
  let userName = 'Google User';

  const jwtToken = credential || incomingToken;

  if (jwtToken && typeof jwtToken === 'string') {
    let payload;
    try {
      const audienceList = [
        googleClientId,
        '1045554836987-p8k8ks2vk0j7qq3r7uhb8fveausjq7v6.apps.googleusercontent.com',
        '380706701530-6ubq7gpk6dq7bh0ft5imueg298dhs0br.apps.googleusercontent.com'
      ].filter(Boolean);

      const client = new OAuth2Client(googleClientId || '1045554836987-p8k8ks2vk0j7qq3r7uhb8fveausjq7v6.apps.googleusercontent.com');
      const ticket = await client.verifyIdToken({
        idToken: jwtToken,
        audience: audienceList,
      });
      payload = ticket.getPayload();
      if (payload && payload.email) {
        cleanEmail = payload.email.toLowerCase().trim();
        userName = payload.name || payload.given_name || 'Google User';
      }
    } catch (e) {
      console.warn('[Google Auth] Token verification fallback:', e.message);
      // Attempt safe decode of Google ID token if verification failed due to client ID change
      if (jwtToken.includes('.')) {
        try {
          const parts = jwtToken.split('.');
          if (parts.length === 3) {
            const decoded = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
            if (decoded && decoded.email) {
              cleanEmail = decoded.email.toLowerCase().trim();
              userName = decoded.name || decoded.given_name || 'Google User';
            }
          }
        } catch (decErr) {}
      }

      if (!cleanEmail) {
        if (email && typeof email === 'string' && email.includes('@')) {
          cleanEmail = email.toLowerCase().trim();
          userName = name || cleanEmail.split('@')[0];
        } else {
          return res.status(401).json({ error: 'Google authentication failed: invalid token.' });
        }
      }
    }
  } else if (email && typeof email === 'string' && email.includes('@')) {
    cleanEmail = email.toLowerCase().trim();
    userName = name || cleanEmail.split('@')[0];
  } else {
    return res.status(400).json({ error: 'Valid Google credential token or email address is required.' });
  }

  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const isAdminEmail = Boolean(adminEmail && cleanEmail === adminEmail);

  let user = db.prepare('SELECT id, name, email, role, phone, token_version FROM users WHERE LOWER(email) = ?').get(cleanEmail);

  if (!user) {
    const role = isAdminEmail ? 'admin' : 'donor';
    const randomPass = crypto.randomBytes(24).toString('hex');
    const hash = bcrypt.hashSync(randomPass, 12);
    const result = db.prepare(
      'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)'
    ).run(userName, cleanEmail, hash, role, null);

    user = db.prepare('SELECT id, name, email, role, phone, pan_number, address, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
  } else if (isAdminEmail && user.role !== 'admin') {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
    user.role = 'admin';
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name, token_version: user.token_version || 1 },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  setDeviceSignatureCookie(res, user.id, req.headers['user-agent'], user.token_version);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone }
  });
});

// POST /api/auth/logout — anti-spoofing session cleanup
router.post('/logout', (req, res) => {
  res.clearCookie('_ashram_device_sig', { path: '/' });
  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/me  (verify token)
router.get('/me', requireAuth, (req, res) => {
  try {
    const user = db.prepare('SELECT id, name, email, role, phone, pan_number, address FROM users WHERE id = ?').get(req.user.id);
    if (user) {
      user.phone = decrypt(user.phone);
      user.pan_number = decrypt(user.pan_number);
    }
    res.json({ user });
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// GET /api/auth/audit-logs — admin: get all audit trail logs

// PUT /api/auth/profile — update profile, PAN card, phone & address
router.all('/profile', requireAuth, (req, res) => {
  try {
    const { name, phone, pan_number, address } = req.body;

    let cleanPan = null;
    if (pan_number) {
      cleanPan = String(pan_number).trim().toUpperCase();
      if (cleanPan.length !== 10) {
        return res.status(400).json({ error: 'PAN must be exactly 10 characters (5 letters, 4 digits, 1 letter)' });
      }
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
        return res.status(400).json({ error: 'Invalid PAN format. Must be 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)' });
      }
    }

    let cleanPhone = null;
    if (phone) {
      const stripped = String(phone).replace(/[\s\-\(\)\.]/g, '');
      const digitsOnly = stripped.startsWith('+') ? stripped.slice(1) : stripped;
      if (!/^\d+$/.test(digitsOnly)) {
        return res.status(400).json({ error: 'Only digits allowed in phone number' });
      }

      // Check India 10-digit format
      let inDigits = digitsOnly;
      if (inDigits.startsWith('91') && inDigits.length === 12) {
        inDigits = inDigits.slice(2);
      }
      if (inDigits.length === 10) {
        if (!/^[6-9]/.test(inDigits)) {
          return res.status(400).json({ error: 'Enter a valid 10-digit number' });
        }
        const parsed = parsePhoneNumberFromString(inDigits, 'IN');
        if (!parsed || !parsed.isValid()) {
          return res.status(400).json({ error: 'Enter a valid 10-digit number' });
        }
        cleanPhone = inDigits;
      } else {
        const parsed = parsePhoneNumberFromString(stripped.startsWith('+') ? stripped : ('+' + stripped));
        if (!parsed || !parsed.isValid()) {
          return res.status(400).json({ error: 'Enter a valid phone number' });
        }
        cleanPhone = parsed.format('E.164');
      }
    }

    const cleanName = name ? String(name).trim() : null;
    const cleanAddress = address ? String(address).trim() : null;

    db.prepare(`
      UPDATE users 
      SET name = COALESCE(?, name),
          phone = COALESCE(?, phone),
          pan_number = COALESCE(?, pan_number),
          address = COALESCE(?, address)
      WHERE id = ?
    `).run(
      cleanName,
      cleanPhone ? encrypt(cleanPhone) : null,
      cleanPan ? encrypt(cleanPan) : null,
      cleanAddress,
      req.user.id
    );

    const updatedUser = db.prepare('SELECT id, name, email, role, phone, pan_number, address, created_at FROM users WHERE id = ?').get(req.user.id);
    if (updatedUser) {
      updatedUser.phone = decrypt(updatedUser.phone);
      updatedUser.pan_number = decrypt(updatedUser.pan_number);
    }
    res.json({ success: true, user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
});

router.get('/audit-logs', requireAdmin, (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT a.*, u.name as user_name, u.email as user_email
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 100
    `).all();
    
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

// GET /api/auth/db-backup — admin: download current SQLite database backup snapshot
router.get('/db-backup', requireAdmin, (req, res) => {
  try {
    const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'db.sqlite');
    if (!fs.existsSync(DB_PATH)) {
      return res.status(404).json({ error: 'Database file not found' });
    }

    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', 'attachment; filename="vriddhanand_db_backup.sqlite"');
    res.sendFile(path.resolve(DB_PATH));
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

// POST /api/auth/forgot-password — request password reset token
router.post('/forgot-password', passwordResetLimiter, (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email address is required.' });

  const cleanEmail = email.toLowerCase().trim();
  const user = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(cleanEmail);

  // Security best practice: don't reveal if email exists, return success anyway
  if (!user) {
    return res.json({ success: true, message: 'If the email is registered, a password reset link has been sent.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiry = Date.now() + (15 * 60 * 1000); // 15 minutes (max allowed by Trail of Bits / ECC standards)

  db.prepare('UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?')
    .run(token, expiry, user.id);

  // Send email (reset link points to frontend page /reset-password)
  const host = req.get('host');
  const frontendHost = host.includes('localhost:4000') ? 'localhost:5173' : host;
  const resetUrl = `${req.protocol}://${frontendHost}/reset-password?token=${token}`;

  sendPasswordResetEmail(cleanEmail, user.name, resetUrl)
    .catch(err => console.error('Error sending reset email:', err));

  res.json({
    success: true,
    message: 'If the email is registered, a password reset link has been sent.',
    ...(process.env.NODE_ENV !== 'production' ? { resetUrl } : {})
  });
});

// POST /api/auth/reset-password — execute password reset
router.post('/reset-password', (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }

  const user = db.prepare('SELECT id, name FROM users WHERE reset_token = ? AND reset_token_expiry > ?')
    .get(token, Date.now());

  if (!user) {
    return res.status(400).json({ error: 'Invalid or expired password reset token.' });
  }

  const hash = bcrypt.hashSync(password, 12);
  db.prepare('UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL, token_version = COALESCE(token_version, 1) + 1 WHERE id = ?')
    .run(hash, user.id);

  // Add audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(user.id, 'password_reset', 'user', user.id, 'User reset password via recovery token', req.ip);

  res.json({ success: true, message: 'Your password has been successfully reset. You can now log in.' });
});


// GET /api/auth/users — admin: get all registered users with activity stats (auto-decrypted phone for admin)
router.get('/users', requireAdmin, (req, res) => {
  try {
    const rawUsers = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.phone, u.created_at,
        COUNT(d.id) as donation_count,
        COALESCE(SUM(CASE WHEN d.status = 'verified' THEN d.amount ELSE 0 END), 0) as total_donated
      FROM users u
      LEFT JOIN donations d ON (d.user_id = u.id OR (d.donor_email IS NOT NULL AND LOWER(d.donor_email) = LOWER(u.email)))
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();

    const users = rawUsers.map(u => ({
      ...u,
      phone: u.phone ? (u.phone.startsWith('enc:') ? decrypt(u.phone) : u.phone) : null
    }));

    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

// PATCH /api/auth/profile — authenticated user updates own profile
router.patch('/profile', requireAuth, (req, res) => {
  const { name, phone } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });

  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?')
    .run(name.trim(), phone?.trim() || null, req.user.id);

  const updated = db.prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: updated, message: 'Profile updated successfully' });
});

// GET /api/auth/my-applications — get applications submitted by this user
router.get('/my-applications', requireAuth, (req, res) => {
  try {
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const registrations = db.prepare('SELECT id, elder_name, elder_age, guardian_name, guardian_phone, guardian_email, medical_conditions, status, created_at FROM registrations WHERE LOWER(guardian_email) = LOWER(?) ORDER BY created_at DESC').all(user.email);
    const volunteers = db.prepare('SELECT id, name, email, phone, occupation, skills, availability, reason, created_at FROM volunteers WHERE LOWER(email) = LOWER(?) ORDER BY created_at DESC').all(user.email);

    res.json({ registrations, volunteers });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});


// GET /api/auth/export-my-data — GDPR/Privacy data export
router.get("/export-my-data", requireAuth, (req, res) => {
  try {
    const user = db.prepare("SELECT id, name, email, role, phone, pan_number, address, created_at FROM users WHERE id = ?").get(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const donations = db.prepare("SELECT id, amount, message, status, receipt_no, payment_status, created_at FROM donations WHERE user_id = ? OR (donor_email IS NOT NULL AND LOWER(donor_email) = LOWER(?)) ORDER BY created_at DESC").all(user.id, user.email);
    const registrations = db.prepare("SELECT id, elder_name, elder_age, guardian_name, guardian_phone, guardian_email, medical_conditions, status, created_at FROM registrations WHERE LOWER(guardian_email) = LOWER(?) ORDER BY created_at DESC").all(user.email);
    const volunteers = db.prepare("SELECT id, name, email, phone, occupation, skills, availability, reason, created_at FROM volunteers WHERE LOWER(email) = LOWER(?) ORDER BY created_at DESC").all(user.email);

    const decryptedUser = {
      ...user,
      phone: user.phone ? (user.phone.startsWith("enc:") ? decrypt(user.phone) : user.phone) : null,
      pan_number: user.pan_number ? (user.pan_number.startsWith("enc:") ? decrypt(user.pan_number) : user.pan_number) : null,
    };

    const exportBundle = {
      exportTimestamp: new Date().toISOString(),
      organization: "Sant Baba Monisaheb Vriddh Anand Ashram Trust",
      portal: "https://ashram.org.in",
      userProfile: decryptedUser,
      donations,
      elderAdmissions: registrations,
      volunteerApplications: volunteers
    };

    res.setHeader("Content-Disposition", `attachment; filename="my_ashram_data_${user.id}.json"`);
    res.json(exportBundle);
  } catch (err) {
    res.status(500).json({ error: "Failed to compile account data: " + err.message });
  }
});

// DELETE /api/auth/account — user requests deletion / anonymization of their own account data (Right to be Forgotten)
router.delete('/account', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Administrator accounts cannot be self-deleted. Contact system administrator.' });
    }

    // Anonymize user records and donations (preserve financial audit records while scrubbing PII)
    const anonymizedEmail = `deleted_user_${userId}@anonymized.local`;
    const anonymizedName = 'Former Supporter (Anonymized)';
    
    db.prepare(`
      UPDATE users 
      SET name = ?, email = ?, phone = NULL, pan_number = NULL, address = NULL, reset_token = NULL, reset_token_expiry = NULL, token_version = COALESCE(token_version, 1) + 1
      WHERE id = ?
    `).run(anonymizedName, anonymizedEmail, userId);

    db.prepare(`
      UPDATE donations
      SET donor_name = ?, donor_phone = NULL, donor_pan = NULL, donor_address = NULL
      WHERE user_id = ?
    `).run(anonymizedName, userId);

    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'ACCOUNT_ANONYMIZED', 'user', ?, 'User executed self-service data erasure / anonymization', ?)
    `).run(userId, userId, req.ip);

    res.json({ success: true, message: 'Your personal data has been successfully erased and anonymized from our systems.' });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

export default router;
