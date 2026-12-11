import express from 'express';
import crypto from 'crypto';
import db from '../db.js';
import { requireAdmin, optionalAuth } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import Razorpay from 'razorpay';
import { sendReceiptEmail } from '../services/emailService.js';
import { encrypt, decrypt } from '../services/cryptoService.js';
import { invalidateCache } from '../middleware/cache.js';

const router = express.Router();

function getRazorpay() {
  const key_id = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const key_secret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials not configured in environment');
  }
  return new Razorpay({ key_id, key_secret });
}


const MEAL_CONFIG = {
  breakfast: { label: 'Morning Tea & Satvik Breakfast', amount: 2500 },
  lunch: { label: 'Full Satvik Lunch for All Elders', amount: 5000 },
  dinner: { label: 'Evening Tea & Wholesome Dinner', amount: 3500 },
  full_day: { label: 'Full Day Annadaan (All 3 Meals)', amount: 11000 },
  special_feast: { label: 'Special Festival Sweet Feast with Fresh Fruits', amount: 15000 }
};

// ─── 1. PUBLIC: GET /api/meals/calendar — View Booked Dates for Month ───────────
router.get('/calendar', (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7); // YYYY-MM
    const rows = db.prepare(`
      SELECT id, booking_date, meal_type, meal_label, amount, occasion, in_honor_of, is_anonymous, donor_name, created_at
      FROM meal_sponsorships
      WHERE booking_date LIKE ? AND payment_status = 'paid'
      ORDER BY booking_date ASC
    `).all(`${month}%`);

    const formatted = rows.map(r => ({
      id: r.id,
      booking_date: r.booking_date,
      meal_type: r.meal_type,
      meal_label: r.meal_label,
      amount: r.amount,
      occasion: r.occasion,
      in_honor_of: r.in_honor_of,
      sponsor_name: r.is_anonymous ? 'A Devoted Well-Wisher' : r.donor_name,
      is_anonymous: Boolean(r.is_anonymous)
    }));

    res.json({ success: true, month, count: formatted.length, bookings: formatted, mealConfig: MEAL_CONFIG });
  } catch (err) {
    logger.error({ error: err.message }, '[Annadaan Calendar Error]');
    res.status(500).json({ success: false, error: 'Failed to load Annadaan calendar.' });
  }
});

// ─── 2. PUBLIC: POST /api/meals/create-booking — Initiate Annadaan Order ─────────
router.post('/create-booking', optionalAuth, async (req, res) => {
  try {
    const {
      donor_name,
      donor_email,
      donor_phone,
      donor_pan,
      donor_address,
      booking_date,
      meal_type,
      custom_amount,
      occasion,
      in_honor_of,
      special_notes,
      is_anonymous
    } = req.body;

    if (!donor_name || !donor_email || !donor_phone || !booking_date || !meal_type) {
      return res.status(400).json({ success: false, error: 'Missing required booking details (name, email, phone, date, meal type).' });
    }

    const config = MEAL_CONFIG[meal_type] || { label: 'Special Annadaan Seva', amount: 5000 };
    const amount = Number(custom_amount) && Number(custom_amount) >= config.amount ? Number(custom_amount) : config.amount;

    // Check if the same meal type is already booked for this date
    const existing = db.prepare(`
      SELECT id, meal_label FROM meal_sponsorships
      WHERE booking_date = ? AND meal_type = ? AND payment_status = 'paid'
    `).get(booking_date, meal_type);

    if (existing) {
      return res.status(409).json({
        success: false,
        error: `This date (${booking_date}) already has a sponsor for ${config.label}. Please select another meal or date.`
      });
    }

    const rzp = getRazorpay();
    const receiptId = `meal_${Date.now().toString().slice(-6)}_${crypto.randomBytes(2).toString('hex')}`;

    let razorpayOrder = null;
    try {
      razorpayOrder = await rzp.orders.create({
        amount: Math.round(amount * 100),
        currency: 'INR',
        receipt: receiptId,
        notes: {
          seva: 'Annadaan Meal Sponsorship',
          date: booking_date,
          meal: config.label,
          donor: donor_name
        }
      });
    } catch (rzpErr) {
      logger.warn({ error: rzpErr.message }, '[Razorpay Meal Order Notice] Falling back to offline booking token.');
      razorpayOrder = {
        id: `order_offline_${receiptId}`,
        amount: Math.round(amount * 100),
        currency: 'INR'
      };
    }

    const insertRes = db.prepare(`
      INSERT INTO meal_sponsorships (
        donor_name, donor_email, donor_phone, donor_pan, donor_address,
        booking_date, meal_type, meal_label, amount, occasion, in_honor_of,
        special_notes, payment_status, razorpay_order_id, is_anonymous
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(
      donor_name.trim(),
      donor_email.trim().toLowerCase(),
      donor_phone.trim(),
      donor_pan ? donor_pan.trim().toUpperCase() : null,
      donor_address || null,
      booking_date,
      meal_type,
      config.label,
      amount,
      occasion || 'General Blessing',
      in_honor_of || null,
      special_notes || null,
      razorpayOrder.id,
      is_anonymous ? 1 : 0
    );

    res.json({
      success: true,
      bookingId: insertRes.lastInsertRowid,
      orderId: razorpayOrder.id,
      amount: amount * 100,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID || 'rzp_test_ashram_public',
      mealLabel: config.label,
      bookingDate: booking_date
    });
  } catch (err) {
    logger.error({ error: err.message }, '[Annadaan Create Booking Error]');
    res.status(500).json({ success: false, error: err.message || 'Failed to create meal booking.' });
  }
});

// ─── 3. PUBLIC: POST /api/meals/verify-payment — Confirm Annadaan & Issue 80G ────
router.post('/verify-payment', optionalAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    const booking = db.prepare('SELECT * FROM meal_sponsorships WHERE id = ? OR razorpay_order_id = ?').get(bookingId, razorpay_order_id);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking record not found.' });
    }

    // Verify HMAC signature if secret configured and not offline order
    if (process.env.RAZORPAY_KEY_SECRET && razorpay_order_id && !razorpay_order_id.startsWith('order_offline_') && razorpay_signature) {
      const generated = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      if (generated !== razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Invalid payment signature. Verification failed.' });
      }
    }

    const paymentIdToSave = razorpay_payment_id || `pay_offline_${Date.now()}`;

    // Mark meal sponsorship as paid
    db.prepare(`
      UPDATE meal_sponsorships
      SET payment_status = 'paid', razorpay_payment_id = ?
      WHERE id = ?
    `).run(paymentIdToSave, booking.id);

    // Sync into donations table for unified 80G receipting and official token
    const token = `VA-80G-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const encPhone = booking.donor_phone ? encrypt(booking.donor_phone) : null;
    const encEmail = booking.donor_email ? encrypt(booking.donor_email) : null;
    const encPan = booking.donor_pan ? encrypt(booking.donor_pan) : null;

    db.prepare(`
      INSERT INTO donations (
        user_id, amount, status, razorpay_payment_id, razorpay_order_id,
        payment_token, donor_name, donor_email, donor_phone, donor_pan,
        donor_address, message
      ) VALUES (?, ?, 'completed', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user?.id || null,
      booking.amount,
      paymentIdToSave,
      razorpay_order_id || booking.razorpay_order_id,
      token,
      booking.donor_name,
      encEmail,
      encPhone,
      encPan,
      booking.donor_address,
      `Annadaan Meal Sponsorship | Occasion: ${booking.occasion || 'Seva'} | In Honor of: ${booking.in_honor_of || 'Self'} | Meal: ${booking.meal_label} on ${booking.booking_date}`
    );

    // Send thank you email with 80G receipt in background
    try {
      sendReceiptEmail({
        donorName: booking.donor_name,
        donorEmail: booking.donor_email,
        donorPhone: booking.donor_phone,
        donorPan: booking.donor_pan,
        donorAddress: booking.donor_address,
        amount: booking.amount,
        paymentToken: token,
        paymentId: paymentIdToSave,
        date: booking.booking_date,
        category: `Annadaan — ${booking.meal_label}`
      }).catch(e => logger.warn(`[Annadaan Receipt Email] ${e.message}`));
    } catch (e) {}

    invalidateCache('stats');
    invalidateCache('donations');

    res.json({
      success: true,
      message: `Annadaan seva confirmed for ${booking.booking_date}! 80G receipt issued.`,
      receiptNumber: token,
      booking: {
        id: booking.id,
        booking_date: booking.booking_date,
        meal_label: booking.meal_label,
        amount: booking.amount,
        occasion: booking.occasion,
        in_honor_of: booking.in_honor_of
      }
    });
  } catch (err) {
    logger.error({ error: err.message }, '[Annadaan Verify Error]');
    res.status(500).json({ success: false, error: err.message || 'Failed to verify Annadaan payment.' });
  }
});

// ─── 4. ADMIN: GET /api/meals/admin/all — List All Annadaan Bookings ─────────────
router.get(['/admin/all', '/admin', '/all', '/'], requireAdmin, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT * FROM meal_sponsorships
      ORDER BY booking_date DESC, id DESC
    `).all();
    res.json({ success: true, count: rows.length, bookings: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── 5. ADMIN: POST /api/meals/admin/manual — Offline Staff Entry ───────────────
router.post(['/admin/manual', '/manual'], requireAdmin, (req, res) => {
  try {
    const { donor_name, donor_phone, donor_email, booking_date, meal_type, amount, occasion, in_honor_of, special_notes } = req.body;
    if (!donor_name || !booking_date || !meal_type || !amount) {
      return res.status(400).json({ error: 'Missing required manual booking fields.' });
    }
    const config = MEAL_CONFIG[meal_type] || { label: 'Annadaan Seva' };
    const offlineToken = `OFFLINE-${Date.now().toString().slice(-6)}`;

    const r = db.prepare(`
      INSERT INTO meal_sponsorships (
        donor_name, donor_phone, donor_email, booking_date, meal_type,
        meal_label, amount, occasion, in_honor_of, special_notes,
        payment_status, razorpay_order_id, razorpay_payment_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)
    `).run(
      donor_name,
      donor_phone || '9999999999',
      donor_email || 'ashram@monibabaashram.org',
      booking_date,
      meal_type,
      config.label,
      Number(amount),
      occasion || 'Cash / In-person Seva',
      in_honor_of || '',
      special_notes || 'Entered by Ashram staff',
      offlineToken,
      offlineToken
    );

    res.json({ success: true, bookingId: r.lastInsertRowid, message: 'Offline Annadaan recorded successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 6. ADMIN: DELETE /api/meals/admin/:id — Delete Booking ──────────────────────
router.delete(['/admin/:id', '/:id'], requireAdmin, (req, res) => {
  try {
    db.prepare('DELETE FROM meal_sponsorships WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Booking removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
