import express from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitize } from '../utils/sanitize.js';
import { invalidateCache } from '../middleware/cache.js';

const router = express.Router();

// GET /api/reviews — Public: get approved reflections
router.get('/', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  try {
    const reviews = db.prepare(`
      SELECT id, name, relationship, rating, comment, created_at 
      FROM reviews 
      WHERE status = 'approved'
      ORDER BY created_at DESC 
      LIMIT 20
    `).all();
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve reviews' });
  }
});

// POST /api/reviews — Public: submit new reflection (pending moderation)
router.post('/', (req, res) => {
  const { name, relationship, rating, comment } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  if (!comment || !comment.trim() || comment.trim().length < 10) {
    return res.status(400).json({ error: 'Please share at least 10 characters in your reflection.' });
  }

  const cleanRating = Math.min(5, Math.max(1, parseInt(rating) || 5));
  const cleanName = sanitize(name.trim().slice(0, 80));
  const cleanRel = sanitize((relationship || 'Visitor').trim().slice(0, 60));
  const cleanComment = sanitize(comment.trim().slice(0, 1000));

  // Anti-spam duplicate check in last 60 seconds
  const recent = db.prepare(`
    SELECT id FROM reviews 
    WHERE name = ? AND comment = ? AND created_at > datetime('now', '-60 seconds')
  `).get(cleanName, cleanComment);

  if (recent) {
    return res.status(429).json({ error: 'Duplicate submission received. Please wait.' });
  }

  db.prepare(`
    INSERT INTO reviews (name, relationship, rating, comment, status)
    VALUES (?, ?, ?, ?, 'pending')
  `).run(cleanName, cleanRel, cleanRating, cleanComment);

  res.status(201).json({
    success: true,
    message: 'Thank you for sharing your reflection. It has been sent to our administrator for review.'
  });
});

// ─── ADMIN ENDPOINTS ──────────────────────────────────────────────────────────

// GET /api/reviews/all — Admin: view all reviews (paginated / filtered)
router.get('/all', requireAdmin, (req, res) => {
  const status = req.query.status;
  let query = 'SELECT * FROM reviews';
  const params = [];

  if (status && ['pending', 'approved', 'rejected'].includes(status)) {
    query += ' WHERE status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC LIMIT 100';

  const reviews = db.prepare(query).all(...params);
  res.json({ reviews });
});

// PATCH /api/reviews/:id/approve — Admin: approve review
router.patch('/:id/approve', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!review) return res.status(404).json({ error: 'Review not found' });

  db.prepare(`
    UPDATE reviews 
    SET status = 'approved', reviewed_at = datetime('now'), reviewed_by = ?
    WHERE id = ?
  `).run(req.user.id, id);

  invalidateCache('reviews');
  const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  res.json({ success: true, message: 'Review approved and published.', review: updated });
});

// PATCH /api/reviews/:id/reject — Admin: reject review
router.patch('/:id/reject', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!review) return res.status(404).json({ error: 'Review not found' });

  db.prepare(`
    UPDATE reviews 
    SET status = 'rejected', reviewed_at = datetime('now'), reviewed_by = ?
    WHERE id = ?
  `).run(req.user.id, id);

  invalidateCache('reviews');
  const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  res.json({ success: true, message: 'Review marked as rejected.', review: updated });
});

// DELETE /api/reviews/:id — Admin: delete review
router.delete('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  invalidateCache('reviews');
  res.json({ success: true, message: 'Review deleted.' });
});

export default router;
