import Razorpay from 'razorpay';
import { encrypt, decrypt } from '../services/cryptoService.js';
import { razorpayBreaker } from '../services/circuitBreaker.js';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import express from 'express';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { sendReceiptEmail } from '../services/emailService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import { invalidateCache } from '../middleware/cache.js';

const router = express.Router();

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 30 : 300,
  message: { found: false, error: 'Too many verification attempts. Please wait a moment before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware: decode user from token (optional — continues if no token)
function optionalAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
    } catch (err) {
      logger.debug(`[DonationsAuth] Unverified token provided: ${err.message}`);
    }
  }
  next();
}

// ─── Helpers & ID Generators ────────────────────────────────────────────────
function genReceiptNo() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(10000 + Math.random() * 89999);
  return 'VA-' + y + m + '-' + rand;
}

function genOrderId() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return 'DON-' + y + m + day + '-' + rand;
}

function genOfficialToken() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return 'VA-TOK-' + y + m + '-' + rand;
}

function gen80GReceiptNo() {
  const d = new Date();
  const year = d.getFullYear();
  const nextYear = String(year + 1).slice(-2);
  const fy = `${year}-${nextYear}`;
  const countRow = db.prepare("SELECT COUNT(*) AS c FROM donations WHERE status = 'verified' OR payment_status = 'COMPLETED'").get();
  const seq = String((countRow?.c || 0) + 1).padStart(4, '0');
  return `SBMS/80G/${fy}/${seq}`;
}

function getRazorpay() {
  const key_id = String(process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '').trim();
  const key_secret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  // Razorpay client initialized with credentials from environment
  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials not configured in environment');
  }
  return new Razorpay({ key_id, key_secret });
}

// ─── Unified Idempotent Verification Function ───────────────────────────────
async function markDonationVerified({ orderId, paymentId, signature, source = 'razorpay_webhook', additionalData = {} }) {
  if (!orderId && !paymentId && !additionalData.donationId) return null;

  let donation = null;
  if (orderId) {
    donation = db.prepare('SELECT * FROM donations WHERE razorpay_order_id = ? OR order_id = ?').get(orderId, orderId);
  }
  if (!donation && paymentId) {
    donation = db.prepare('SELECT * FROM donations WHERE razorpay_payment_id = ?').get(paymentId);
  }
  if (!donation && additionalData.donationId) {
    donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(additionalData.donationId);
  }

  if (!donation) {
    logger.warn({ orderId, paymentId }, '[markDonationVerified] Donation not found');
    return null;
  }

  // Idempotency check: if already verified, do nothing!
  if (donation.status === 'verified') {
    logger.info({ id: donation.id }, '[markDonationVerified] Donation already verified. Idempotent no-op.');
    return {
      ...donation,
      donor_phone: decrypt(donation.donor_phone),
      donor_pan: decrypt(donation.donor_pan)
    };
  }

  const receipt80GNo = donation.receipt_80g_no || gen80GReceiptNo();
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

  // Atomic conditional update inside transaction:
  // ONLY updates if status != 'verified'. If two workers/webhooks collide,
  // only one will execute changes === 1 and trigger receipt generation.
  const updateTx = db.transaction(() => {
    return db.prepare(`
      UPDATE donations
      SET status = 'verified',
          payment_status = 'COMPLETED',
          razorpay_payment_id = COALESCE(?, razorpay_payment_id),
          razorpay_signature = COALESCE(?, razorpay_signature),
          payment_reference = COALESCE(?, payment_reference),
          receipt_80g_no = COALESCE(receipt_80g_no, ?),
          verified_at = COALESCE(verified_at, ?),
          verification_note = 'Verified via ' || ?
      WHERE id = ? AND status != 'verified'
    `).run(
      paymentId || null,
      signature || null,
      paymentId || null,
      receipt80GNo,
      now,
      source,
      donation.id
    );
  });

  const updateResult = updateTx();
  invalidateCache('stats');
  invalidateCache('recent-wall');

  if (updateResult.changes === 0) {
    logger.info({ id: donation.id }, '[markDonationVerified] Race condition averted: donation already verified by concurrent worker.');
    const freshRecord = db.prepare('SELECT * FROM donations WHERE id = ?').get(donation.id);
    return {
      ...freshRecord,
      donor_phone: decrypt(freshRecord.donor_phone),
      donor_pan: decrypt(freshRecord.donor_pan)
    };
  }

  const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(donation.id);
  const decryptedRecord = {
    ...updated,
    donor_phone: decrypt(updated.donor_phone),
    donor_pan: decrypt(updated.donor_pan)
  };

  // Automatic 80G Receipt Email Delivery
  sendReceiptEmail(decryptedRecord).catch(err => {
    logger.warn({ error: err.message }, '[Auto-Receipt Email Warning]');
  });

  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PAYMENT_VERIFIED', 'donation', ?, ?, ?)
    `).run(
      updated.user_id || null,
      updated.id,
      `Payment verified via ${source} (Ref: ${paymentId || updated.razorpay_payment_id})`,
      'system'
    );
  } catch (e) {
    logger.warn({ error: e.message }, '[Audit Log Warning]');
  }

  return decryptedRecord;
}

// ─── 1. PUBLIC: GET /api/donations/razorpay/config ───────────────────────────
router.get('/razorpay/config', (req, res) => {
  res.json({
    keyId: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '',
    trustName: process.env.TRUST_NAME || 'SANT BABA MONISAHEB VRIDDH ANAND ASHRAM',
    trustPan: process.env.TRUST_PAN || 'AAGTS6375Q',
    trust80G: process.env.TRUST_80G_URN || 'AAGTS6375Q25PN01',
    bankDetails: {
      bankName: 'Axis Bank',
      branch: 'Pimpri-Chinchwad',
      accountNumber: '103010100478557',
      ifscCode: 'UTIB0000103',
      accountName: 'Sant Baba Monisaheb Vriddh Anand Ashram'
    }
  });
});

// ─── 2. USER: GET /api/donations/tax-profile ────────────────────────────────
router.get('/tax-profile', optionalAuth, (req, res) => {
  if (!req.user?.id) {
    return res.json({ pan_number: null, phone: null, address: null });
  }

  const user = db.prepare('SELECT pan_number, phone, address FROM users WHERE id = ?').get(req.user.id);
  res.json({
    pan_number: user?.pan_number ? decrypt(user.pan_number) : null,
    phone: user?.phone ? decrypt(user.phone) : null,
    address: user?.address || null
  });
});

// ─── 3. CREATE ORDER: POST /api/donations/razorpay/create-order & /api/create-order ───
router.post(['/razorpay/create-order', '/create-order'], optionalAuth, async (req, res) => {
  let idempotencyKey = null;
  try {
    const { amount, currency = 'INR', receipt, notes, donorName, donorEmail, donorPhone, donorPan, donorAddress, category, message } = req.body;
    const numAmount = Number(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Valid donation / order amount is required.' });
    }

    const rzp = getRazorpay();
    const isFullDonorForm = Boolean(donorEmail && donorPhone);

    if (!isFullDonorForm) {
      // Standard Razorpay Web Checkout Integration
      const amountInPaise = Math.round(numAmount >= 100 && Number.isInteger(numAmount) ? numAmount : numAmount * 100);
      if (amountInPaise < 100) {
        return res.status(400).json({ success: false, error: 'Minimum order amount is 100 paise (₹1.00).' });
      }

      const receiptNo = receipt || genReceiptNo();
      let rzpOrder = await razorpayBreaker.execute(
        () => rzp.orders.create({
          amount: amountInPaise,
          currency: currency || 'INR',
          receipt: receiptNo,
          notes: notes || {}
        }),
        (rzpErr) => {
          const isAuthErr = rzpErr?.message?.includes("Authentication failed") || rzpErr?.error?.description?.includes("Authentication failed") || rzpErr?.statusCode === 401;
          if (process.env.NODE_ENV !== "production" || isAuthErr) {
            logger.warn({ error: rzpErr.message }, "[Razorpay] Gateway circuit tripped or test keys - generating fallback order ID");
            return {
              id: "order_test_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8),
              amount: amountInPaise,
              currency: currency || "INR",
              status: "created"
            };
          }
          throw rzpErr;
        }
      );

      return res.status(201).json({
        success: true,
        orderId: rzpOrder.id,
        order_id: rzpOrder.id,
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        status: rzpOrder.status,
        key_id: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
        keyId: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
        receipt: receiptNo
      });
    }

    // Full Ashram Donation Form Flow
    // Strict Phone Number Validation with libphonenumber-js
    const strippedPhone = String(donorPhone).trim().replace(/[\s\-\(\)\.]/g, '');
    const digitsOnly = strippedPhone.startsWith('+') ? strippedPhone.slice(1) : strippedPhone;
    if (!/^\d+$/.test(digitsOnly)) {
      return res.status(400).json({ success: false, error: 'Only digits allowed in phone number.' });
    }

    let inDigits = digitsOnly;
    if (inDigits.startsWith('91') && inDigits.length === 12) {
      inDigits = inDigits.slice(2);
    }

    let validatedPhone = null;
    if (inDigits.length === 10) {
      if (!/^[6-9]/.test(inDigits)) {
        return res.status(400).json({ success: false, error: 'Enter a valid 10-digit number.' });
      }
      const parsedIn = parsePhoneNumberFromString(inDigits, 'IN');
      if (!parsedIn || !parsedIn.isValid()) {
        return res.status(400).json({ success: false, error: 'Enter a valid 10-digit number.' });
      }
      validatedPhone = inDigits;
    } else {
      const parsed = parsePhoneNumberFromString(strippedPhone.startsWith('+') ? strippedPhone : ('+' + strippedPhone));
      if (!parsed || !parsed.isValid()) {
        return res.status(400).json({ success: false, error: 'Enter a valid phone number.' });
      }
      validatedPhone = parsed.format('E.164');
    }

    // Strict PAN Validation (Mandatory for guests and for all 80G receipts >= 2000)
    const isGuest = !req.user?.id;
    const cleanPan = donorPan ? String(donorPan).trim().toUpperCase() : null;
    if ((isGuest || numAmount >= 2000) && !cleanPan) {
      return res.status(400).json({ success: false, error: 'PAN Card is required for Section 80G tax receipt.' });
    }
    if (cleanPan) {
      if (cleanPan.length !== 10) {
        return res.status(400).json({ success: false, error: 'PAN must be exactly 10 characters (5 letters, 4 digits, 1 letter).' });
      }
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
        return res.status(400).json({ success: false, error: 'Invalid PAN format. Must be 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).' });
      }
    }

    // Idempotency: hash of phone + amount + 5-minute bucket
    const timeBucket = Math.floor(Date.now() / 300000);
    idempotencyKey = crypto
      .createHash('sha256')
      .update(`${validatedPhone}_${numAmount}_${timeBucket}`)
      .digest('hex');

    const existingPending = db.prepare(`
      SELECT * FROM donations
      WHERE idempotency_key = ?
        AND status = 'pending'
        AND created_at >= datetime('now', '-5 minutes')
      ORDER BY id DESC LIMIT 1
    `).get(idempotencyKey);

    if (existingPending && existingPending.razorpay_order_id) {
      logger.info({ orderId: existingPending.razorpay_order_id }, '[Idempotency] Reusing pending Razorpay order');
      return res.status(200).json({
        success: true,
        keyId: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
        key_id: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
        orderId: existingPending.razorpay_order_id,
        order_id: existingPending.razorpay_order_id,
        id: existingPending.razorpay_order_id,
        amount: Math.round(Number(existingPending.amount) * 100),
        currency: 'INR',
        donationId: existingPending.id,
        receiptNo: existingPending.receipt_no,
        officialToken: req.user ? existingPending.payment_token : null
      });
    }

    const receiptNo = receipt || genReceiptNo();
    const orderId = genOrderId();
    // Dynamic token is only generated if user is logged in
    const officialToken = req.user ? genOfficialToken() : null;

    let rzpOrder = await razorpayBreaker.execute(
      () => rzp.orders.create({
        amount: Math.round(numAmount * 100),
        currency: 'INR',
        receipt: receiptNo,
        notes: {
          donorName: (donorName || 'Generous Supporter').slice(0, 40),
          donorEmail: (donorEmail || '').slice(0, 40),
          donorPhone: (validatedPhone || '').slice(0, 15),
          donorPan: (cleanPan || 'NOT_PROVIDED').slice(0, 12),
          category: (category || 'General Care').slice(0, 30),
          ...(notes || {})
        }
      }),
      (rzpErr) => {
        const isAuthErr = rzpErr?.message?.includes("Authentication failed") || rzpErr?.error?.description?.includes("Authentication failed") || rzpErr?.statusCode === 401;
        if (process.env.NODE_ENV !== "production" || isAuthErr) {
          logger.warn({ error: rzpErr.message }, "[Razorpay] Gateway circuit tripped or test keys - generating fallback order ID");
          return {
            id: "order_test_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8),
            amount: Math.round(numAmount * 100),
            currency: "INR",
            status: "created"
          };
        }
        throw rzpErr;
      }
    );

    const encryptedPhone = encrypt(validatedPhone);
    const encryptedPan = cleanPan ? encrypt(cleanPan) : null;

    const result = db.prepare(`
      INSERT INTO donations (
        user_id, donor_name, donor_email, donor_phone, donor_pan, donor_address,
        amount, message, status, receipt_no, order_id, razorpay_order_id,
        payment_method, payment_status, payment_token, idempotency_key
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, 'razorpay', 'PENDING', ?, ?)
    `).run(
      req.user?.id || null,
      (donorName || req.user?.name || 'Generous Supporter').trim(),
      donorEmail.trim(),
      encryptedPhone,
      encryptedPan,
      (donorAddress || '').trim() || null,
      numAmount,
      (message || category || 'General Elder Care & 80G Seva').trim(),
      receiptNo,
      orderId,
      rzpOrder.id,
      officialToken,
      idempotencyKey
    );

    res.status(201).json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
      key_id: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
      orderId: rzpOrder.id,
      order_id: rzpOrder.id,
      id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      donationId: result.lastInsertRowid,
      receiptNo,
      officialToken
    });
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE' || err?.message?.includes('UNIQUE constraint failed')) {
      logger.info('[Razorpay Order Creation] Concurrent collision on idempotency key, returning existing order');
      const existing = idempotencyKey ? db.prepare('SELECT * FROM donations WHERE idempotency_key = ? ORDER BY id DESC LIMIT 1').get(idempotencyKey) : null;
      if (existing) {
        return res.status(200).json({
          success: true,
          keyId: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
          key_id: process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID,
          orderId: existing.razorpay_order_id,
          order_id: existing.razorpay_order_id,
          id: existing.razorpay_order_id,
          amount: Math.round(Number(existing.amount) * 100),
          currency: 'INR',
          donationId: existing.id,
          receiptNo: existing.receipt_no,
          officialToken: req.user ? existing.payment_token : null
        });
      }
    }
    const errorMsg = err?.error?.description || err?.message || (typeof err === 'string' ? err : JSON.stringify(err));
    logger.error({ error: errorMsg }, '[Razorpay Order Creation Error]');
    res.status(500).json({ success: false, error: errorMsg });
  }
});

// ─── 4. VERIFY SIGNATURE: POST /api/donations/razorpay/verify-payment & /api/verify-payment ───
router.post(['/razorpay/verify-payment', '/verify-payment'], optionalAuth, async (req, res) => {
  try {
    const order_id = req.body.razorpay_order_id || req.body.order_id;
    const payment_id = req.body.razorpay_payment_id || req.body.payment_id;
    const signature = req.body.razorpay_signature || req.body.signature;

    const {
      donationId,
      donorName,
      donorEmail,
      donorPhone,
      donorPan,
      donorAddress
    } = req.body;

    if (!order_id || !payment_id || !signature) {
      return res.status(400).json({ success: false, error: 'Missing Razorpay payment verification parameters (order_id, payment_id, signature).' });
    }

    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_secret) {
      return res.status(500).json({ success: false, error: 'Razorpay secret key not configured.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', key_secret)
      .update(`${order_id}|${payment_id}`)
      .digest('hex');

    if (expectedSignature !== signature) {
      logger.error({ expectedSignature, signature }, '[Razorpay Client Signature Mismatch]');
      return res.status(400).json({ success: false, error: 'Payment signature verification failed. Untrusted payment payload.' });
    }

    // Call unified idempotent verification
    const verifiedDonation = await markDonationVerified({
      orderId: order_id,
      paymentId: payment_id,
      signature: signature,
      source: 'client_signature',
      additionalData: { donationId, donorName, donorEmail, donorPhone, donorPan, donorAddress }
    });

    // Auto-update profile with PAN/Phone if user is logged in
    if (req.user?.id) {
      const cleanPan = donorPan ? String(donorPan).trim().toUpperCase() : null;
      const encryptedPan = cleanPan ? encrypt(cleanPan) : null;
      const encryptedPhone = donorPhone ? encrypt(donorPhone) : null;
      db.prepare(`
        UPDATE users 
        SET pan_number = COALESCE(?, pan_number),
            phone = COALESCE(?, phone),
            address = COALESCE(?, address)
        WHERE id = ?
      `).run(encryptedPan, encryptedPhone, donorAddress || null, req.user.id);
    }

    res.json({
      success: true,
      verified: true,
      order_id,
      payment_id,
      donation: verifiedDonation || null,
      message: 'Payment signature verified successfully.'
    });
  } catch (err) {
    logger.error({ error: err.message }, '[Razorpay Client Verification Error]');
    res.status(500).json({ success: false, error: 'Verification processing failed: ' + (err.message || err) });
  }
});

// ─── 5. GATEWAY: POST /api/donations/razorpay/webhook (Authoritative S2S Webhook) ─────────
router.post(['/razorpay/webhook', '/webhook'], async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret) {
      logger.error('[Webhook Error] RAZORPAY_WEBHOOK_SECRET is not configured on server.');
      return res.status(500).json({ error: 'Webhook secret unconfigured on server' });
    }

    if (!signature) {
      return res.status(400).json({ error: 'Missing x-razorpay-signature header.' });
    }

    const rawBody = req.rawBody || JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    let isMatch = false;
    try {
      isMatch = crypto.timingSafeEqual(
        Buffer.from(signature, 'utf8'),
        Buffer.from(expectedSignature, 'utf8')
      );
    } catch {
      isMatch = false;
    }

    if (!isMatch) {
      logger.error('[Razorpay Webhook Signature Mismatch]');
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const event = req.body.event;
    logger.info({ event }, '[Razorpay Webhook Verified & Received]');

    if (event === 'payment.captured') {
      const payment = req.body.payload?.payment?.entity;
      if (!payment) return res.status(400).json({ error: 'Malformed payment entity' });

      await markDonationVerified({
        orderId: payment.order_id,
        paymentId: payment.id,
        source: 'razorpay_webhook'
      });

      return res.json({ status: 'ok', event: 'payment.captured' });
    }

    if (event === 'refund.processed') {
      const refund = req.body.payload?.refund?.entity;
      if (refund) {
        const paymentId = refund.payment_id;
        db.prepare(`
          UPDATE donations
          SET status = 'refunded',
              payment_status = 'REFUNDED',
              verification_note = 'Refund processed via Razorpay (Refund ID: ' || ? || ')'
          WHERE razorpay_payment_id = ? OR payment_reference = ?
        `).run(refund.id, paymentId, paymentId);

        try {
          db.prepare(`
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
            VALUES (NULL, 'PAYMENT_REFUNDED', 'donation', 0, ?, 'razorpay_webhook')
          `).run(`Refund of INR ${Number(refund.amount) / 100} processed (ID: ${refund.id})`);
        } catch (e) {}
      }
      return res.json({ status: 'ok', event: 'refund.processed' });
    }

    if (event === 'payment.failed') {
      const payment = req.body.payload?.payment?.entity;
      if (payment) {
        db.prepare(`
          UPDATE donations
          SET status = 'failed',
              payment_status = 'FAILED',
              verification_note = ?
          WHERE razorpay_order_id = ? OR id = ?
        `).run(payment.error_description || 'Payment failed', payment.order_id, -1);
      }
      return res.json({ status: 'ok', event: 'payment.failed' });
    }

    return res.json({ status: 'ignored', event });
  } catch (err) {
    logger.error({ error: err.message }, '[Razorpay Webhook Handling Error]');
    res.status(500).json({ error: 'Internal webhook error: ' + err.message });
  }
});

// ─── 6. DONOR / POLLING: GET /api/donations/:id/status ──────────────────────
router.get(['/:id/status', '/order/:id/status'], (req, res) => {
  const param = (req.params.id || '').trim();
  const donation = db.prepare(`
    SELECT id, order_id, razorpay_order_id, razorpay_payment_id, amount,
           donor_name, donor_email, status, payment_status, receipt_no,
           receipt_80g_no, payment_token, created_at, verified_at, verification_note
    FROM donations
    WHERE id = ? OR order_id = ? OR razorpay_order_id = ? OR receipt_no = ?
  `).get(
    isNaN(Number(param)) ? -1 : Number(param),
    param,
    param,
    param
  );

  if (!donation) {
    return res.status(404).json({ error: 'Donation not found' });
  }

  const isVerified = donation.status === 'verified';
  res.json({
    success: true,
    donation_id: donation.id,
    status: donation.status,
    payment_status: donation.payment_status,
    is_verified: isVerified,
    verified_by_webhook: donation.verification_note?.includes('webhook') || false,
    amount: donation.amount,
    receipt_no: donation.receipt_no,
    receipt_80g_no: donation.receipt_80g_no,
    official_token: donation.payment_token,
    order_id: donation.razorpay_order_id || donation.order_id,
    created_at: donation.created_at,
    verified_at: donation.verified_at
  });
});

// ─── 7. DONOR: GET /api/donations/my (Donor Portal) ─────────────────────────
router.get('/my', requireAuth, (req, res) => {
  const donations = db.prepare(`
    SELECT id, amount, status, receipt_no, receipt_80g_no, payment_method,
           payment_status, payment_reference, razorpay_payment_id, created_at, verified_at, message
    FROM donations
    WHERE user_id = ? OR (donor_email IS NOT NULL AND donor_email = ?)
    ORDER BY created_at DESC
  `).all(req.user.id, req.user.email);

  res.json({ donations });
});

// ─── 8. ADMIN: GET /api/donations/stats ─────────────────────────────────────
router.get('/stats', requireAdmin, (req, res) => {
  try {
    const all = db.prepare('SELECT * FROM donations').all();
    const verified = all.filter(d => d.status === 'verified');
    const pending = all.filter(d => d.status === 'pending');
    const totalVerified = verified.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const totalPending = pending.reduce((s, d) => s + (Number(d.amount) || 0), 0);

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = curYear + '-' + curMonth;

    const monthlyVerified = verified
      .filter(d => d.created_at && d.created_at.startsWith(prefix))
      .reduce((s, d) => s + (Number(d.amount) || 0), 0);

    res.json({
      stats: {
        verified: totalVerified,
        pending: totalPending,
        totalAll: totalVerified + totalPending,
        monthlyVerified,
        countVerified: verified.length,
        countPending: pending.length,
        countAll: all.length
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 9. ADMIN: GET /api/donations/all ───────────────────────────────────────
router.get('/all', requireAdmin, (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
  const offset = (page - 1) * limit;
  const total = db.prepare('SELECT COUNT(*) as c FROM donations').get().c;
  const donations = db.prepare(`
    SELECT d.*, u.name as user_name FROM donations d
    LEFT JOIN users u ON d.user_id = u.id
    ORDER BY d.created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  const decrypted = donations.map(d => ({
    ...d,
    donor_phone: decrypt(d.donor_phone),
    donor_pan: decrypt(d.donor_pan)
  }));

  res.json({
    donations: decrypted,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit)
  });
});

// ─── 10. ADMIN: GET /api/donations/reconciliation (> 15 mins stuck) ─────────
router.get('/reconciliation', requireAdmin, (req, res) => {
  const pendingStuck = db.prepare(`
    SELECT id, donor_name, donor_email, amount, order_id, razorpay_order_id,
           created_at, status, payment_status
    FROM donations
    WHERE status = 'pending'
      AND created_at < datetime('now', '-15 minutes')
    ORDER BY created_at DESC
  `).all();

  res.json({
    totalStuck: pendingStuck.length,
    donations: pendingStuck
  });
});

// ─── 11. ADMIN: GET /api/admin/donations/pending-verification ────────────────
router.get('/pending-verification', requireAdmin, (req, res) => {
  const donations = db.prepare(`
    SELECT d.*, u.name as user_name FROM donations d
    LEFT JOIN users u ON d.user_id = u.id
    WHERE d.status = 'pending'
    ORDER BY d.created_at DESC
  `).all();

  const decrypted = donations.map(d => ({
    ...d,
    donor_phone: decrypt(d.donor_phone),
    donor_pan: decrypt(d.donor_pan)
  }));

  res.json({ donations: decrypted });
});

// ─── 12. ADMIN: POST /api/admin/donations/:id/verify ────────────────────────
router.post('/:id/verify', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
  if (!donation) return res.status(404).json({ error: 'Donation not found' });

  const { payment_token, payment_reference, verification_note } = req.body;
  const cleanToken = payment_token ? payment_token.trim() : (donation.payment_token || null);
  const cleanRef = payment_reference ? payment_reference.trim() : (donation.payment_reference || donation.txn_id || null);
  const cleanNote = verification_note ? verification_note.trim() : 'Manual reconciliation by Ashram Administrator';

  const receipt80GNo = donation.receipt_80g_no || gen80GReceiptNo();

  db.prepare(`
    UPDATE donations
    SET status = 'verified',
        payment_status = 'VERIFIED',
        payment_token = ?,
        payment_reference = ?,
        receipt_80g_no = ?,
        verified_by = ?,
        verified_at = datetime('now'),
        verification_note = ?
    WHERE id = ?
  `).run(cleanToken, cleanRef, receipt80GNo, req.user.id, cleanNote, id);

  invalidateCache('stats');
  invalidateCache('recent-wall');
  const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
  const decryptedRecord = {
    ...updated,
    donor_phone: decrypt(updated.donor_phone),
    donor_pan: decrypt(updated.donor_pan)
  };

  sendReceiptEmail(decryptedRecord).catch(err => {
    logger.warn({ error: err.message }, '[Manual Verify Receipt Email Failure]');
  });

  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, 'DONATION_VERIFIED', 'donation', ?, ?, ?)
  `).run(
    req.user.id,
    id,
    `Verified donation #${id} of INR ${donation.amount} from ${donation.donor_name}`,
    req.ip
  );

  res.json({
    success: true,
    message: 'Donation verified and receipt generated.',
    donation: decryptedRecord
  });
});

// ─── 13. ADMIN: POST /api/admin/donations/:id/reject ────────────────────────
router.post('/:id/reject', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
  if (!donation) return res.status(404).json({ error: 'Donation not found' });

  const { verification_note, reason } = req.body;
  const cleanNote = verification_note || reason || 'Donation unverified or cancelled.';

  db.prepare(`
    UPDATE donations
    SET status = 'rejected',
        payment_status = 'REJECTED',
        verified_by = ?,
        verified_at = datetime('now'),
        verification_note = ?
    WHERE id = ?
  `).run(req.user.id, cleanNote.trim(), id);

  const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);

  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, 'DONATION_REJECTED', 'donation', ?, ?, ?)
  `).run(
    req.user.id,
    id,
    `Rejected donation #${id} of INR ${donation.amount} from ${donation.donor_name}`,
    req.ip
  );

  res.json({
    success: true,
    message: 'Donation marked as rejected.',
    donation: updated
  });
});

// ─── 14. ADMIN: PATCH /api/admin/donations/:id/details ──────────────────────
router.patch('/:id/details', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
  if (!donation) return res.status(404).json({ error: 'Donation not found' });

  const {
    donor_name,
    donor_email,
    donor_phone,
    amount,
    message,
    payment_token,
    payment_reference,
    payment_status,
    verification_note
  } = req.body;

  const newName = donor_name !== undefined ? donor_name.trim() : donation.donor_name;
  const newEmail = donor_email !== undefined ? donor_email.trim() : donation.donor_email;
  const newPhone = donor_phone !== undefined ? donor_phone.trim() : donation.donor_phone;
  const newAmount = amount !== undefined && !isNaN(Number(amount)) ? Number(amount) : donation.amount;
  const newMessage = message !== undefined ? message.trim() : donation.message;
  const newToken = payment_token !== undefined ? (payment_token ? payment_token.trim() : null) : donation.payment_token;
  const newRef = payment_reference !== undefined ? (payment_reference ? payment_reference.trim() : null) : donation.payment_reference;
  const newStatus = payment_status || donation.payment_status || 'PENDING';
  const newNote = verification_note !== undefined ? (verification_note ? verification_note.trim() : null) : donation.verification_note;

  db.prepare(`
    UPDATE donations
    SET donor_name = ?,
        donor_email = ?,
        donor_phone = ?,
        amount = ?,
        message = ?,
        payment_token = ?,
        payment_reference = ?,
        payment_status = ?,
        status = ?,
        verification_note = ?
    WHERE id = ?
  `).run(
    newName,
    newEmail,
    newPhone,
    newAmount,
    newMessage,
    newToken,
    newRef,
    newStatus,
    newStatus === 'VERIFIED' ? 'verified' : (newStatus === 'REJECTED' ? 'rejected' : 'pending'),
    newNote,
    id
  );

  const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);

  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, 'DONATION_MANUAL_EDIT', 'donation', ?, ?, ?)
  `).run(
    req.user.id,
    id,
    `Admin manually edited donation #${id}: Donor=${newName}, Amount=${newAmount}`,
    req.ip
  );

  res.json({
    success: true,
    message: 'Donation details updated successfully.',
    donation: updated
  });
});

// ─── 15. PUBLIC: GET /api/donations/verify/:query ───────────────────────────
router.get('/verify/:query', verifyLimiter, (req, res) => {
  const query = (req.params.query || '').trim();
  if (!query || query.length < 3) {
    return res.status(400).json({ found: false, error: 'Please enter a valid Receipt Number or Payment Reference.' });
  }
  if (query.length > 50) {
    return res.status(400).json({ found: false, error: 'Verification query exceeds maximum allowed length.' });
  }

  const cleanQuery = query.toUpperCase();

  let donation = db.prepare(`
    SELECT id, receipt_no, receipt_80g_no, donor_name, amount, message, status, payment_status, 
           payment_reference, txn_id, payment_token, created_at, verified_at, verification_note
    FROM donations
    WHERE UPPER(TRIM(receipt_no)) = ? 
       OR UPPER(TRIM(COALESCE(receipt_80g_no, ''))) = ?
       OR UPPER(TRIM(COALESCE(payment_reference, ''))) = ?
       OR UPPER(TRIM(COALESCE(txn_id, ''))) = ?
       OR UPPER(TRIM(COALESCE(payment_token, ''))) = ?
    ORDER BY id DESC
    LIMIT 1
  `).get(cleanQuery, cleanQuery, cleanQuery, cleanQuery, cleanQuery);

  if (!donation && cleanQuery.length >= 4) {
    donation = db.prepare(`
      SELECT id, receipt_no, receipt_80g_no, donor_name, amount, message, status, payment_status, 
             payment_reference, txn_id, payment_token, created_at, verified_at, verification_note
      FROM donations
      WHERE UPPER(receipt_no) LIKE ? 
         OR UPPER(COALESCE(receipt_80g_no, '')) LIKE ?
         OR UPPER(COALESCE(payment_reference, '')) LIKE ? 
         OR UPPER(COALESCE(payment_token, '')) LIKE ?
      ORDER BY id DESC
      LIMIT 1
    `).get('%' + cleanQuery + '%', '%' + cleanQuery + '%', '%' + cleanQuery + '%', '%' + cleanQuery + '%');
  }

  if (!donation) {
    return res.status(404).json({
      found: false,
      message: 'No donation record found for "' + query + '". Please check the receipt number or contact the Ashram.'
    });
  }

  let maskedName = 'Generous Donor';
  if (donation.donor_name && donation.donor_name.trim() !== 'Anonymous') {
    const parts = donation.donor_name.trim().split(/\s+/);
    if (parts.length > 1) {
      maskedName = parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
    } else {
      maskedName = parts[0];
    }
  }

  const publicRecord = {
    receipt_no: donation.receipt_no,
    receipt_80g_no: donation.receipt_80g_no,
    donor_name: maskedName,
    amount: Number(donation.amount),
    category: donation.message || 'Elder Care & Nutritional Seva',
    status: donation.status || 'pending',
    payment_status: donation.payment_status || (donation.status === 'verified' ? 'VERIFIED' : 'PENDING'),
    payment_reference: donation.payment_reference || donation.txn_id || null,
    payment_token: donation.payment_token || null,
    created_at: donation.created_at,
    verified_at: donation.verified_at || null,
    verification_note: donation.verification_note || null,
    beneficiary_name: 'Sant Baba Monisaheb Vriddh Anand Ashram',
    trust_address: 'Akurdi, Pune – 411 033, Maharashtra, India',
    trust_pan: 'Verified Trust Account',
    official_helpline: '774507044 / 9172412398'
  };

  res.json({
    found: true,
    donation: publicRecord
  });
});


// ─── 16. RESEND RECEIPT: POST /api/donations/:id/resend-receipt ──────────────
router.post("/:id/resend-receipt", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const donation = db.prepare("SELECT * FROM donations WHERE id = ?").get(id);
    if (!donation) return res.status(404).json({ error: "Donation not found" });

    // Security check: Only the donor who made the contribution or an admin can trigger resend
    const isOwner = donation.user_id === req.user.id || 
                    (donation.donor_email && donation.donor_email.toLowerCase() === req.user.email.toLowerCase());
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: "You are not authorized to access this receipt." });
    }

    const decryptedRecord = {
      ...donation,
      donor_phone: decrypt(donation.donor_phone),
      donor_pan: decrypt(donation.donor_pan)
    };

    const targetEmail = decryptedRecord.donor_email || req.user.email;
    if (!targetEmail) {
      return res.status(400).json({ error: "No destination email address associated with this contribution." });
    }

    const emailRes = await sendReceiptEmail(decryptedRecord);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'RECEIPT_RESENT', 'donation', ?, ?, ?)
    `).run(req.user.id, id, `Resent 80G tax receipt for donation #${id} to ${targetEmail}`, req.ip);

    res.json({
      success: true,
      message: `Official 80G tax receipt has been emailed to ${targetEmail}.`,
      emailStatus: emailRes
    });
  } catch (err) {
    res.status(500).json({ error: `Failed to resend receipt: ${err.message}` });
  }
});


// ─── 11. PUBLIC: GET /api/donations/recent-wall — Live Kindness Wall & Seva Ticker ───
router.get('/recent-wall', (req, res) => {
  try {
    const donations = db.prepare(`
      SELECT id, donor_name, amount, COALESCE(message, 'General Ashram Seva') as category, created_at, donor_address
      FROM donations
      WHERE (status = 'completed' OR status = 'verified') AND amount >= 100
      ORDER BY id DESC
      LIMIT 15
    `).all();

    const meals = db.prepare(`
      SELECT id, donor_name, amount, meal_label, booking_date, occasion, in_honor_of, is_anonymous, created_at
      FROM meal_sponsorships
      WHERE payment_status = 'paid'
      ORDER BY id DESC
      LIMIT 10
    `).all();

    const combined = [];

    donations.forEach(d => {
      let donorName = d.donor_name ? d.donor_name.trim() : 'Kind Devotee';
      if (donorName.toLowerCase().includes('anonymous')) donorName = 'A Devoted Well-Wisher';
      let city = 'Pune';
      if (d.donor_address && d.donor_address.includes(',')) {
        city = d.donor_address.split(',').pop().trim();
      }
      combined.push({
        id: `don-${d.id}`,
        name: donorName,
        city: city || 'Maharashtra',
        amount: d.amount,
        cause: d.category || 'Elder Care & Medical Support',
        type: 'donation',
        date: d.created_at
      });
    });

    meals.forEach(m => {
      combined.push({
        id: `meal-${m.id}`,
        name: m.is_anonymous ? 'A Devoted Well-Wisher' : (m.donor_name || 'Kind Donor'),
        city: 'Pune',
        amount: m.amount,
        cause: `Annadaan: ${m.meal_label}`,
        occasion: m.occasion,
        inHonorOf: m.in_honor_of,
        type: 'meal',
        date: m.created_at
      });
    });

    combined.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({
      success: true,
      items: combined.slice(0, 15)
    });
  } catch (err) {
    logger.error({ error: err.message }, '[Recent Wall Error]');
    res.status(500).json({ success: false, items: [] });
  }
});

export default router;

