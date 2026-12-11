import backgroundQueue from '../services/backgroundQueue.js';
import express from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitize } from '../utils/sanitize.js';
import { validateBody, contactSchema } from '../validators/schemas.js';
import { sendAdminNotification, sendReplyEmail } from '../services/emailService.js';
import { verifyRecaptcha } from '../services/recaptchaService.js';

const router = express.Router();

// POST /api/contact — Submit inquiry or contact query, dispatching notification to sbms2106@gmail.com
router.post('/', validateBody(contactSchema), async (req, res) => {
  const { name, email, phone, subject, message, recaptcha_token } = req.body;

  const clientIp = req.headers["cf-connecting-ip"] || req.ip;
  const captcha = await verifyRecaptcha(recaptcha_token, clientIp);
  if (!captcha.success) {
    return res.status(400).json({ error: captcha.error });
  }

  const result = db.prepare(`
    INSERT INTO contact_messages (name, email, phone, subject, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(sanitize(name), sanitize(email), sanitize(phone || ''), sanitize(subject || ''), sanitize(message));

  // Dispatch alert in background FIFO queue so response is 0ms instant
  backgroundQueue.enqueue(`Contact Inquiry from ${name}`, async () => {
    await sendAdminNotification({
      subject: `New Inquiry / Query from ${name}: ${subject || 'Website Message'}`,
      text: `New contact inquiry received on the Ashram website:

` +
            `Sender Name: ${name}
` +
            `Sender Email: ${email}
` +
            `Phone: ${phone || 'Not provided'}
` +
            `Subject: ${subject || 'General Inquiry'}

` +
            `Message:
${message}

` +
            `Target: Ashram Administrator
` +
            `Submitted: ${new Date().toLocaleString('en-IN')}`
    });
  });

  res.status(201).json({ 
    success: true, 
    id: result.lastInsertRowid,
    queued: true,
    message: 'Your inquiry has been submitted and queued for administrator review.'
  });
});

// GET /api/contact — Admin portal view
router.get('/', requireAdmin, (req, res) => {
  const messages = db.prepare(`SELECT * FROM contact_messages ORDER BY created_at DESC`).all();
  res.json({ messages });
});


// POST /api/contact/:id/reply — Admin reply by email
router.post('/:id/reply', requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { replyText, subject } = req.body;

  if (!replyText || !replyText.trim()) {
    return res.status(400).json({ error: 'Reply text is required.' });
  }

  const msg = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });

  const cleanReply = replyText.trim();
  const cleanSubject = subject ? subject.trim() : ('Re: ' + (msg.subject || 'Inquiry to Sant Baba Moni Sahib Vriddh Anand Ashram'));

  try {
    await sendReplyEmail({
      to: msg.email,
      toName: msg.name,
      subject: cleanSubject,
      replyText: cleanReply,
      originalMessage: msg.message
    });
  } catch (emailErr) {
    return res.status(500).json({ error: `Failed to dispatch email reply: ${emailErr.message}` });
  }

  db.prepare(`
    UPDATE contact_messages
    SET replied_at = datetime('now'),
        reply_text = ?,
        replied_by = ?
    WHERE id = ?
  `).run(cleanReply, req.user.id, id);

  const updated = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id);

  // Record in audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, 'CONTACT_REPLIED', 'contact_message', ?, ?, ?)
  `).run(req.user.id, id, 'Replied to ' + msg.email + ': ' + cleanSubject, req.ip);

  res.json({
    success: true,
    message: 'Reply sent successfully to ' + msg.email,
    contactMessage: updated
  });
});

export default router;
