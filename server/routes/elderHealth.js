import express from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = express.Router();

// ─── 1. ADMIN: GET /api/admin/elder-health — List Vitals & Daily Logs ───────────
router.get(['/', '/admin'], requireAdmin, (req, res) => {
  try {
    const { campus, q, limit = 50, offset = 0 } = req.query;
    let query = 'SELECT * FROM elder_health_logs WHERE 1=1';
    const params = [];

    if (campus && campus !== 'all') {
      query += ' AND campus LIKE ?';
      params.push(`%${campus}%`);
    }

    if (q) {
      query += ' AND (resident_name LIKE ? OR caretaker_notes LIKE ? OR recorded_by LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    query += ' ORDER BY log_date DESC, id DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const rows = db.prepare(query).all(...params);
    const totalCount = db.prepare('SELECT count(*) as c FROM elder_health_logs').get().c;

    res.json({
      success: true,
      count: rows.length,
      total: totalCount,
      logs: rows
    });
  } catch (err) {
    logger.error({ error: err.message }, '[Elder Health Logs Error]');
    res.status(500).json({ success: false, error: 'Failed to fetch elder health logs.' });
  }
});

// ─── 2. ADMIN: POST /api/admin/elder-health — Add New Vitals Log ────────────────
router.post(['/', '/admin'], requireAdmin, (req, res) => {
  try {
    const {
      resident_name,
      age,
      campus = 'Akurdi Main Campus',
      log_date = new Date().toISOString().slice(0, 10),
      blood_pressure,
      blood_sugar,
      pulse,
      weight_kg,
      medications_given = 1,
      caretaker_notes,
      recorded_by
    } = req.body;

    if (!resident_name || !resident_name.trim()) {
      return res.status(400).json({ success: false, error: 'Resident name is required.' });
    }

    const result = db.prepare(`
      INSERT INTO elder_health_logs (
        resident_name, age, campus, log_date, blood_pressure,
        blood_sugar, pulse, weight_kg, medications_given,
        caretaker_notes, recorded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      resident_name.trim(),
      age ? Number(age) : null,
      campus,
      log_date,
      blood_pressure ? blood_pressure.trim() : null,
      blood_sugar ? blood_sugar.trim() : null,
      pulse ? Number(pulse) : null,
      weight_kg ? Number(weight_kg) : null,
      medications_given ? 1 : 0,
      caretaker_notes ? caretaker_notes.trim() : null,
      recorded_by ? recorded_by.trim() : 'Staff Nurse'
    );

    const created = db.prepare('SELECT * FROM elder_health_logs WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Elder health log recorded.', log: created });
  } catch (err) {
    logger.error({ error: err.message }, '[Add Elder Health Log Error]');
    res.status(500).json({ success: false, error: err.message || 'Failed to save health log.' });
  }
});

// ─── 3. ADMIN: GET /api/admin/elder-health/residents — Quick Summary per Resident ─
router.get('/residents', requireAdmin, (req, res) => {
  try {
    const residents = db.prepare(`
      SELECT resident_name, age, campus, MAX(log_date) as last_checkup, count(*) as total_logs
      FROM elder_health_logs
      GROUP BY resident_name
      ORDER BY last_checkup DESC
    `).all();
    res.json({ success: true, residents });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── 4. ADMIN: DELETE /api/admin/elder-health/:id — Delete Log ───────────────────
router.delete(['/:id', '/admin/:id'], requireAdmin, (req, res) => {
  try {
    db.prepare('DELETE FROM elder_health_logs WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Health record deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
