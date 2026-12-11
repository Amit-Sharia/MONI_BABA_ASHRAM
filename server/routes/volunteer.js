import backgroundQueue from '../services/backgroundQueue.js';
import express from "express";
import db from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { invalidateCache } from "../middleware/cache.js";
import { sanitize } from "../utils/sanitize.js";
import { validateBody, volunteerSchema } from "../validators/schemas.js";
import { sendAdminNotification } from "../services/emailService.js";
import { verifyRecaptcha } from "../services/recaptchaService.js";

const router = express.Router();

// Ensure status column exists in volunteers
try {
  const cols = db.prepare("PRAGMA table_info(volunteers)").all().map(c => c.name);
  if (!cols.includes("status")) {
    db.prepare("ALTER TABLE volunteers ADD COLUMN status TEXT DEFAULT 'pending'").run();
  }
} catch (e) {}

// 1. PUBLIC / ADMIN: POST /api/volunteer — submit volunteer application
router.post("/", async (req, res) => {
  const { name, fullName, email, phone, age, occupation, skills, availability, reason, recaptcha_token, status } = req.body;
  const resolvedName = name || fullName;

  if (!resolvedName || !email || !phone) {
    return res.status(400).json({ error: "Name, email, and phone are required." });
  }

  const clientIp = req.headers["cf-connecting-ip"] || req.ip;
  if (recaptcha_token) {
    const captcha = await verifyRecaptcha(recaptcha_token, clientIp);
    if (!captcha.success) {
      return res.status(400).json({ error: captcha.error });
    }
  }

  const cleanEmail = email.trim().toLowerCase();

  // Insert application
  const result = db.prepare(`
    INSERT INTO volunteers (name, email, phone, age, occupation, skills, availability, reason, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    sanitize(resolvedName.trim()),
    cleanEmail,
    sanitize(phone.trim()),
    sanitize(age || null),
    sanitize(occupation || null),
    sanitize(skills || null),
    sanitize(availability || null),
    sanitize(reason || null),
    sanitize(status || "pending")
  );

  // Dispatch alert in background FIFO queue
  backgroundQueue.enqueue(`Volunteer Application Alert: ${resolvedName}`, async () => {
    await sendAdminNotification({
      subject: `New Volunteer Inquiry: ${resolvedName} (${occupation || "Volunteer"})`,
      text: `New volunteer application received:

Name: ${resolvedName}
Email: ${cleanEmail}
Phone: ${phone}
Skills / Interests: ${skills || "General service"}
Availability: ${availability || "Flexible"}
Reason / Message: ${reason || "Wants to serve"}

Delivered to Trust Email: sbms2106@gmail.com`
    });
  });

  const application = db.prepare("SELECT * FROM volunteers WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ success: true, application });
});

// 2. ADMIN: GET /api/volunteer — all volunteers
router.get("/", requireAdmin, (req, res) => {
  const volunteers = db.prepare("SELECT * FROM volunteers ORDER BY created_at DESC").all();
  res.json({ volunteers });
});

// 3. ADMIN: PUT /api/volunteer/:id — Update volunteer application / status
router.put("/:id", requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare("SELECT * FROM volunteers WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Volunteer application not found" });

  const name = req.body.name !== undefined ? sanitize(req.body.name) : existing.name;
  const email = req.body.email !== undefined ? sanitize(req.body.email.toLowerCase()) : existing.email;
  const phone = req.body.phone !== undefined ? sanitize(req.body.phone) : existing.phone;
  const skills = req.body.skills !== undefined ? sanitize(req.body.skills) : existing.skills;
  const availability = req.body.availability !== undefined ? sanitize(req.body.availability) : existing.availability;
  const occupation = req.body.occupation !== undefined ? sanitize(req.body.occupation) : existing.occupation;
  const status = req.body.status !== undefined ? sanitize(req.body.status) : (existing.status || "pending");
  const reason = req.body.reason !== undefined ? sanitize(req.body.reason) : existing.reason;

  db.prepare(`
    UPDATE volunteers
    SET name = ?, email = ?, phone = ?, skills = ?, availability = ?, occupation = ?, status = ?, reason = ?
    WHERE id = ?
  `).run(name, email, phone, skills, availability, occupation, status, reason, id);

  // Audit log
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'VOLUNTEER_UPDATED', 'volunteer', ?, ?, ?)
    `).run(req.user?.id || 1, id, `Updated volunteer #${id} (${name}) status: ${status}`, req.ip);
  } catch (e) {}

  const updated = db.prepare("SELECT * FROM volunteers WHERE id = ?").get(id);
  invalidateCache('stats');
  res.json({ success: true, message: "Volunteer record updated successfully", volunteer: updated });
});

// 4. ADMIN: DELETE /api/volunteer/:id — Delete volunteer application
router.delete("/:id", requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare("SELECT * FROM volunteers WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Volunteer application not found" });

  db.prepare("DELETE FROM volunteers WHERE id = ?").run(id);

  // Audit log
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'VOLUNTEER_DELETED', 'volunteer', ?, ?, ?)
    `).run(req.user?.id || 1, id, `Deleted volunteer record #${id} for ${existing.name}`, req.ip);
  } catch (e) {}

  invalidateCache('stats');
  res.json({ success: true, message: `Volunteer application for ${existing.name} deleted successfully.` });
});

export default router;
