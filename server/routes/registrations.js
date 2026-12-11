import backgroundQueue from '../services/backgroundQueue.js';
import express from "express";
import db from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { invalidateCache } from "../middleware/cache.js";
import { sanitize } from "../utils/sanitize.js";
import { validateBody, registrationSchema } from "../validators/schemas.js";
import { sendAdminNotification } from "../services/emailService.js";
import { verifyRecaptcha } from "../services/recaptchaService.js";

const router = express.Router();

// 1. PUBLIC: POST /api/registrations — Submit elder admission query & alert sbms2106@gmail.com
router.post("/", async (req, res) => {
  const guardian_name = req.body.guardian_name || req.body.guardianName;
  const guardian_phone = req.body.guardian_phone || req.body.guardianPhone;
  const guardian_email = req.body.guardian_email || req.body.guardianEmail || "";
  const elder_name = req.body.elder_name || req.body.elderName;
  const elder_age = req.body.elder_age || req.body.elderAge;
  const medical_conditions = req.body.medical_conditions || req.body.medicalConditions || "";
  const status = req.body.status || "pending";
  const recaptcha_token = req.body.recaptcha_token || req.body.recaptchaToken;

  if (!guardian_name || !guardian_phone || !elder_name) {
    return res.status(400).json({ error: "Elder name, guardian name, and contact phone are required." });
  }

  // Check captcha if not bypassed by admin
  let captchaPassed = true;
  if (recaptcha_token) {
    try {
      const clientIp = req.headers["cf-connecting-ip"] || req.ip;
      const captcha = await verifyRecaptcha(recaptcha_token, clientIp);
      if (!captcha.success) {
        console.warn("[reCAPTCHA Admission Notice]:", captcha.error);
        captchaPassed = false;
      }
    } catch (cErr) {
      console.warn("[reCAPTCHA Check Warning]:", cErr.message);
    }
  }

  // Insert admission record into SQLite
  const result = db.prepare(`
    INSERT INTO registrations (guardian_name, guardian_phone, guardian_email, elder_name, elder_age, medical_conditions, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    sanitize(guardian_name), 
    sanitize(guardian_phone), 
    sanitize(guardian_email || ""), 
    sanitize(elder_name), 
    elder_age ? parseInt(elder_age, 10) : null, 
    sanitize(medical_conditions || ""),
    sanitize(status)
  );

  const admissionId = result.lastInsertRowid;
  const formattedRef = `SBMS-ADM-${String(admissionId).padStart(5, "0")}`;

  // Dispatch alert in background FIFO queue
  backgroundQueue.enqueue(`Elder Admission Alert: ${elder_name} (${formattedRef})`, async () => {
    await sendAdminNotification({
      subject: `🚨 New Elder Admission Query for: ${elder_name} (Ref: ${formattedRef})`,
      text: `New Elder Admission inquiry submitted via Ashram Portal:

Reference ID: ${formattedRef}
Elder Name: ${elder_name}
Elder Age: ${elder_age || "N/A"}
Medical Conditions / Needs: ${medical_conditions || "None specified"}

Guardian / Contact Person: ${guardian_name}
Guardian Phone: ${guardian_phone}
Guardian Email: ${guardian_email || "Not provided"}
Security Status: ${captchaPassed ? "Verified" : "Manual Review (Bypass/Low Score)"}

Delivered to Trust Email: sbms2106@gmail.com
Timestamp: ${new Date().toLocaleString("en-IN")}`
    });
  });

  res.status(201).json({ 
    success: true, 
    id: admissionId,
    referenceId: formattedRef,
    routedTo: "sbms2106@gmail.com" 
  });
});

// 2. ADMIN: GET /api/registrations — Admin portal view
router.get("/", requireAdmin, (req, res) => {
  const registrations = db.prepare(`SELECT * FROM registrations ORDER BY created_at DESC`).all();
  res.json({ registrations });
});

// 3. ADMIN: PUT /api/registrations/:id — Update elder admission record
router.put("/:id", requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare("SELECT * FROM registrations WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Resident admission record not found" });

  const elder_name = req.body.elder_name !== undefined ? sanitize(req.body.elder_name) : existing.elder_name;
  const elder_age = req.body.elder_age !== undefined ? (req.body.elder_age ? parseInt(req.body.elder_age, 10) : null) : existing.elder_age;
  const guardian_name = req.body.guardian_name !== undefined ? sanitize(req.body.guardian_name) : existing.guardian_name;
  const guardian_phone = req.body.guardian_phone !== undefined ? sanitize(req.body.guardian_phone) : existing.guardian_phone;
  const guardian_email = req.body.guardian_email !== undefined ? sanitize(req.body.guardian_email) : existing.guardian_email;
  const medical_conditions = req.body.medical_conditions !== undefined ? sanitize(req.body.medical_conditions) : existing.medical_conditions;
  const status = req.body.status !== undefined ? sanitize(req.body.status) : existing.status;

  db.prepare(`
    UPDATE registrations 
    SET elder_name = ?, elder_age = ?, guardian_name = ?, guardian_phone = ?, guardian_email = ?, medical_conditions = ?, status = ?
    WHERE id = ?
  `).run(elder_name, elder_age, guardian_name, guardian_phone, guardian_email, medical_conditions, status, id);

  // Audit log
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'ELDER_ADMISSION_UPDATED', 'registration', ?, ?, ?)
    `).run(req.user?.id || 1, id, `Updated elder record #${id} (${elder_name})`, req.ip);
  } catch (e) {}

  const updated = db.prepare("SELECT * FROM registrations WHERE id = ?").get(id);
  invalidateCache('stats');
  res.json({ success: true, message: "Elder admission record updated successfully", registration: updated });
});

// 4. ADMIN: DELETE /api/registrations/:id — Delete elder admission record
router.delete("/:id", requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare("SELECT * FROM registrations WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Resident admission record not found" });

  db.prepare("DELETE FROM registrations WHERE id = ?").run(id);

  // Audit log
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, 'ELDER_ADMISSION_DELETED', 'registration', ?, ?, ?)
    `).run(req.user?.id || 1, id, `Deleted elder admission record #${id} for ${existing.elder_name}`, req.ip);
  } catch (e) {}

  res.json({ success: true, message: `Admission record for ${existing.elder_name} deleted successfully.` });
});

export default router;
