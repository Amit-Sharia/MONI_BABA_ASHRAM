import { z } from "zod";

// Phone number regex: 10 digits starting with 6-9 (standard Indian mobile)
const phonePattern = /^[6-9]\d{9}$/;

// ── Auth Schemas ──────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("Invalid email address format"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  email: z.string().email("Invalid email address format"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  phone: z.string().regex(phonePattern, "Phone must be a valid 10-digit Indian mobile number").optional().nullable().or(z.literal("")),
});

// ── Donation Schema ────────────────────────────────────────────────────────────

export const donationSchema = z.object({
  amount: z.coerce.number().min(10, "Donation amount must be at least ₹10").max(10000000, "Donation amount cannot exceed ₹1,00,00,000"),
  donorName: z.string().min(2, "Donor name must be at least 2 characters").optional().nullable().or(z.literal("")),
  donorEmail: z.string().email("Invalid donor email address format").optional().nullable().or(z.literal("")),
  donorPhone: z.string().regex(phonePattern, "Donor phone must be a valid 10-digit mobile number").optional().nullable().or(z.literal("")),
  message: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  paymentReference: z.string().min(4, "Payment reference must be at least 4 characters").optional().nullable(),
});

// ── Volunteer Schema ──────────────────────────────────────────────────────────

export const volunteerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long").optional(),
  fullName: z.string().min(2, "Full name must be at least 2 characters long").optional(),
  email: z.string().email("Invalid email address format"),
  phone: z.string().regex(phonePattern, "Phone number must be a valid 10-digit mobile number"),
  availability: z.string().optional().nullable(),
  age: z.coerce.number().min(16, "Volunteer age must be at least 16 years").max(90, "Volunteer age must be 90 or below").optional().nullable().or(z.literal("")),
  occupation: z.string().optional().nullable(),
  skills: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
  recaptcha_token: z.string().optional().nullable(),
}).passthrough().refine(
  (data) => data.name || data.fullName,
  { message: "Either name or fullName is required", path: ["name"] }
);

// ── Contact Schema ────────────────────────────────────────────────────────────

export const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  email: z.string().email("Invalid email address format"),
  phone: z.string().regex(phonePattern, "Phone number must be a valid 10-digit mobile number").optional().nullable().or(z.literal("")),
  subject: z.string().optional().nullable(),
  message: z.string().min(5, "Message must be at least 5 characters long"),
  recaptcha_token: z.string().optional().nullable(),
}).passthrough();

// ── Registration Schema (supports snake_case and camelCase) ───────────────────

export const registrationSchema = z.object({
  guardian_name: z.string().min(2, "Guardian name is required").optional(),
  guardianName: z.string().min(2, "Guardian name is required").optional(),
  guardian_phone: z.string().regex(phonePattern, "Guardian phone must be a valid 10-digit mobile number").optional(),
  guardianPhone: z.string().regex(phonePattern, "Guardian phone must be a valid 10-digit mobile number").optional(),
  guardian_email: z.string().email("Invalid email address format").optional().or(z.literal("")).nullable(),
  guardianEmail: z.string().email("Invalid email address format").optional().or(z.literal("")).nullable(),
  elder_name: z.string().min(2, "Elder name is required").optional(),
  elderName: z.string().min(2, "Elder name is required").optional(),
  elder_age: z.coerce.number().min(50, "Elder age must be at least 50 years").max(120, "Elder age must be 120 or below").optional().nullable(),
  elderAge: z.coerce.number().min(50, "Elder age must be at least 50 years").max(120, "Elder age must be 120 or below").optional().nullable(),
  medical_conditions: z.string().optional().nullable(),
  medicalConditions: z.string().optional().nullable(),
  recaptcha_token: z.string().optional().nullable(),
  recaptchaToken: z.string().optional().nullable(),
}).passthrough().refine(
  (data) => (data.guardian_name || data.guardianName) && (data.guardian_phone || data.guardianPhone) && (data.elder_name || data.elderName),
  { message: "Guardian name, phone, and elder name are required" }
);

// ── Middleware helper ─────────────────────────────────────────────────────────

export const validateBody = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors = {};
      const issues = error.issues || error.errors || [];
      issues.forEach((err) => {
        const path = err.path.join(".");
        fieldErrors[path] = err.message;
      });
      return res.status(400).json({ error: issues[0]?.message || "Validation failed", fields: fieldErrors });
    }
    next(error);
  }
};
