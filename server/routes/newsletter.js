import express from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitize } from '../utils/sanitize.js';

const router = express.Router();

// POST /api/newsletter/subscribe — public subscribe endpoint
router.post('/subscribe', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  const cleanEmail = sanitize(email.trim().toLowerCase());
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  try {
    const exists = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(cleanEmail);
    if (exists) {
      return res.status(200).json({ success: true, message: 'You are already subscribed to our newsletter.' });
    }

    db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(cleanEmail);
    res.status(201).json({ success: true, message: 'Thank you for subscribing to the Vriddhanand Ashram newsletter!' });
  } catch (err) {
    res.status(500).json({ error: 'Server error processing subscription request.' });
  }
});

// GET /api/newsletter/subscribers — admin only: view subscribers
router.get('/subscribers', requireAdmin, (req, res) => {
  try {
    const subscribers = db.prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC').all();
    res.json({ subscribers });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

// DELETE /api/newsletter/subscribers/:id — admin only: delete subscriber
router.delete('/subscribers/:id', requireAdmin, (req, res) => {
  const subscriberId = parseInt(req.params.id);
  try {
    const subscriber = db.prepare('SELECT * FROM newsletter_subscribers WHERE id = ?').get(subscriberId);
    if (!subscriber) return res.status(404).json({ error: 'Subscriber not found' });

    db.prepare('DELETE FROM newsletter_subscribers WHERE id = ?').run(subscriberId);
    
    // Add audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(req.user.id, 'delete_subscriber', 'newsletter_subscriber', subscriberId, `Unsubscribed email: ${subscriber.email}`, req.ip);

    res.json({ success: true, message: 'Subscriber removed successfully.' });
  } catch (err) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  }
});

export default router;
