import express from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitize } from '../utils/sanitize.js';
import { invalidateCache } from '../middleware/cache.js';
import { z } from 'zod';

const router = express.Router();

// Validation schemas
const createEventSchema = z.object({
  title: z.string().min(2).max(200),
  start: z.string().min(1),
  end: z.string().min(1),
  category: z.string().optional().default('general'),
  description: z.string().optional().nullable(),
});

const updateEventSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  start: z.string().min(1).optional(),
  end: z.string().min(1).optional(),
  category: z.string().optional(),
  description: z.string().optional().nullable(),
});

const rsvpSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(10).max(15),
});

function validateBody(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fields = {};
        error.issues.forEach(e => { fields[e.path.join('.')] = e.message; });
        return res.status(400).json({ error: 'Validation failed', fields });
      }
      next(error);
    }
  };
}

// GET /api/events
router.get('/', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  try {
    const events = db.prepare('SELECT * FROM events ORDER BY start ASC').all();
    res.json({ events });
  } catch (error) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message });
  }
});

// POST /api/events (admin only)
router.post('/', requireAdmin, validateBody(createEventSchema), (req, res) => {
  const { title, start, end, category, description } = req.body;

  try {
    const result = db.prepare(`
      INSERT INTO events (title, start, end, category, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      sanitize(title.trim()),
      start,
      end,
      category || 'general',
      description ? sanitize(description.trim()) : null
    );

    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
    invalidateCache('events');
    invalidateCache('stats');
    res.status(201).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message });
  }
});

// PUT /api/events/:id (admin only) — Edit existing event
router.put('/:id', requireAdmin, validateBody(updateEventSchema), (req, res) => {
  try {
    const eventId = req.params.id;
    const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!existing) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const { title, start, end, category, description } = req.body;

    db.prepare(`
      UPDATE events 
      SET 
        title = COALESCE(?, title),
        start = COALESCE(?, start),
        end = COALESCE(?, end),
        category = COALESCE(?, category),
        description = CASE WHEN ? IS NOT NULL THEN ? ELSE description END
      WHERE id = ?
    `).run(
      title ? sanitize(title.trim()) : null,
      start || null,
      end || null,
      category || null,
      description !== undefined ? sanitize(description || '') : null,
      description !== undefined ? sanitize(description || '') : null,
      eventId
    );

    const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    invalidateCache('events');
    invalidateCache('stats');
    res.json({ success: true, event: updated });
  } catch (error) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message });
  }
});

// DELETE /api/events/:id (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  try {
    const eventId = req.params.id;
    const event = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    db.prepare('DELETE FROM event_rsvps WHERE event_id = ?').run(eventId);
    db.prepare('DELETE FROM events WHERE id = ?').run(eventId);
    invalidateCache('events');
    invalidateCache('stats');
    res.json({ success: true, message: 'Event deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message });
  }
});

// POST /api/events/:id/rsvp — Submit RSVP for an event
router.post('/:id/rsvp', validateBody(rsvpSchema), (req, res) => {
  const { name, email, phone } = req.body;
  const eventId = req.params.id;

  if (!name?.trim() || !email?.trim() || !phone?.trim()) {
    return res.status(400).json({ error: 'Name, email, and phone number are required.' });
  }

  try {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const result = db.prepare(`
      INSERT INTO event_rsvps (event_id, name, email, phone)
      VALUES (?, ?, ?, ?)
    `).run(eventId, sanitize(name.trim()), sanitize(email.trim()), sanitize(phone.trim()));

    res.status(201).json({ success: true, rsvp_id: result.lastInsertRowid });
  } catch (error) {
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message });
  }
});

// POST /api/events/subscribe-notifications — Register client device for event notifications
router.post('/subscribe-notifications', (req, res) => {
  try {
    const clientId = req.body.client_id || ('client_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9));
    const userAgent = req.headers['user-agent'] || 'unknown';
    const ip = req.ip || '127.0.0.1';

    db.prepare(`
      INSERT INTO event_notification_subscribers (client_id, user_agent, ip_address, status)
      VALUES (?, ?, ?, 'active')
      ON CONFLICT(client_id) DO UPDATE SET
        user_agent = excluded.user_agent,
        status = 'active',
        created_at = datetime('now')
    `).run(clientId, userAgent, ip);

    res.json({
      success: true,
      client_id: clientId,
      message: 'Subscribed to event notifications successfully.'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register notification subscriber: ' + err.message });
  }
});

// GET /api/events/notifications/status — Check subscriber count / status
router.get('/notifications/status', (req, res) => {
  try {
    const countRow = db.prepare("SELECT COUNT(*) as c FROM event_notification_subscribers WHERE status = 'active'").get();
    res.json({
      success: true,
      activeSubscribers: countRow ? countRow.c : 0
    });
  } catch (err) {
    res.json({ success: true, activeSubscribers: 0 });
  }
});

export default router;
