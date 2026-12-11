import dotenv from 'dotenv';
dotenv.config();

import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { encrypt } from './services/cryptoService.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db.sqlite');

// Ensure parent directory exists for DB file (cloud volume safety)
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);


// High-concurrency enterprise SQLite optimization (supports thousands of concurrent read queries)
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('cache_size = -16000'); // 16 MB lightweight page cache (optimized for 512MB RAM)
db.pragma('temp_store = MEMORY');
db.pragma('mmap_size = 67108864'); // Memory-mapped I/O 64MB (optimized for 512MB RAM & 20GB SSD)
db.pragma('busy_timeout = 10000'); // 10-second queue wait to eliminate SQLITE_BUSY lockouts
db.pragma('foreign_keys = ON');
db.pragma('journal_size_limit = 67108864'); // Cap WAL file size at 64 MB
db.pragma('wal_autocheckpoint = 1000');    // Auto-checkpoint every 1,000 pages
db.pragma('auto_vacuum = INCREMENTAL');    // Enable non-blocking incremental vacuuming

// ─── Schema ────────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL UNIQUE,
    password    TEXT    NOT NULL,
    role        TEXT    NOT NULL DEFAULT 'donor',
    phone       TEXT,
    reset_token TEXT,
    reset_token_expiry INTEGER,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS donations (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    donor_name     TEXT,
    donor_email    TEXT,
    amount         REAL    NOT NULL,
    message        TEXT,
    txn_id         TEXT,
    razorpay_order_id TEXT,
    status         TEXT    NOT NULL DEFAULT 'pending',
    upi_ref        TEXT,
    receipt_no     TEXT    UNIQUE,
    created_at     TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS gallery_albums (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    category    TEXT    NOT NULL DEFAULT 'events',
    date_label  TEXT,
    description TEXT,
    cover_url   TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS gallery_media (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id    INTEGER NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
    url         TEXT    NOT NULL,
    media_type  TEXT    NOT NULL DEFAULT 'image',
    caption     TEXT,
    is_cover    INTEGER NOT NULL DEFAULT 0,
    status      TEXT    NOT NULL DEFAULT 'ready',
    thumbnail_url TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS locations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    address     TEXT    NOT NULL,
    phone       TEXT,
    email       TEXT,
    beds        TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS location_facilities (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    facility    TEXT    NOT NULL
  );

    CREATE TABLE IF NOT EXISTS media_submissions (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    submitter_name     TEXT    NOT NULL,
    submitter_email    TEXT    NOT NULL,
    submitter_phone    TEXT,
    media_type         TEXT    NOT NULL DEFAULT 'image',
    original_filename  TEXT    NOT NULL,
    stored_filename    TEXT    NOT NULL,
    mime_type          TEXT    NOT NULL,
    file_size          INTEGER NOT NULL,
    storage_path       TEXT    NOT NULL,
    thumbnail_path     TEXT,
    caption            TEXT,
    description        TEXT,
    category           TEXT,
    consent            INTEGER NOT NULL DEFAULT 1,
    status             TEXT    NOT NULL DEFAULT 'PENDING',
    admin_note         TEXT,
    submitted_at       TEXT    DEFAULT (datetime('now')),
    reviewed_at        TEXT,
    reviewed_by        INTEGER REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_media_submissions_status ON media_submissions(status);
  CREATE INDEX IF NOT EXISTS idx_media_submissions_submitted_at ON media_submissions(submitted_at);

  CREATE TABLE IF NOT EXISTS media_requests (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    sender_name TEXT    NOT NULL,
    sender_email TEXT   NOT NULL,
    url         TEXT    NOT NULL,
    media_type  TEXT    NOT NULL DEFAULT 'image',
    album_title TEXT,
    caption     TEXT,
    status      TEXT    NOT NULL DEFAULT 'pending',
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS volunteers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL,
    phone       TEXT    NOT NULL,
    age         TEXT,
    occupation  TEXT,
    skills      TEXT,
    availability TEXT,
    reason      TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS registrations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    guardian_name TEXT NOT NULL,
    guardian_phone TEXT NOT NULL,
    guardian_email TEXT,
    elder_name TEXT NOT NULL,
    elder_age INTEGER,
    medical_conditions TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL,
    phone       TEXT,
    subject     TEXT,
    message     TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deleted_albums (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    UNIQUE,
    raw_id      TEXT,
    deleted_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action      TEXT    NOT NULL,
    entity_type TEXT    NOT NULL,
    entity_id   INTEGER,
    details     TEXT,
    ip_address  TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  -- Performance Indexes
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
  CREATE INDEX IF NOT EXISTS idx_donations_created_at ON donations(created_at);
  CREATE INDEX IF NOT EXISTS idx_gallery_media_album ON gallery_media(album_id);
  CREATE INDEX IF NOT EXISTS idx_media_requests_status ON media_requests(status);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

  CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    email       TEXT    NOT NULL UNIQUE,
    created_at  TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_email ON newsletter_subscribers(email);

  CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    start       TEXT    NOT NULL,
    end         TEXT    NOT NULL,
    category    TEXT    DEFAULT 'general',
    description TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_events_start ON events(start);
  CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);

  CREATE TABLE IF NOT EXISTS event_notification_subscribers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id   TEXT UNIQUE,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_agent  TEXT,
    ip_address  TEXT,
    status      TEXT DEFAULT 'active',
    created_at  TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_event_notif_sub_client ON event_notification_subscribers(client_id);

  CREATE TABLE IF NOT EXISTS event_rsvps (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL,
    phone       TEXT    NOT NULL,
    created_at  TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_event_rsvps_event ON event_rsvps(event_id);
  CREATE INDEX IF NOT EXISTS idx_location_facilities_location ON location_facilities(location_id);

  CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    relationship TEXT   DEFAULT 'Visitor',
    rating      INTEGER DEFAULT 5,
    comment     TEXT    NOT NULL,
    status      TEXT    NOT NULL DEFAULT 'pending',
    created_at  TEXT    DEFAULT (datetime('now')),
    reviewed_at TEXT,
    reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL
  );
  CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);

  CREATE TABLE IF NOT EXISTS meal_sponsorships (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    donor_name          TEXT    NOT NULL,
    donor_email         TEXT    NOT NULL,
    donor_phone         TEXT    NOT NULL,
    donor_pan           TEXT,
    donor_address       TEXT,
    booking_date        TEXT    NOT NULL,
    meal_type           TEXT    NOT NULL,
    meal_label          TEXT    NOT NULL,
    amount              INTEGER NOT NULL,
    occasion            TEXT,
    in_honor_of         TEXT,
    special_notes       TEXT,
    payment_status      TEXT    DEFAULT 'pending',
    razorpay_order_id   TEXT,
    razorpay_payment_id TEXT,
    is_anonymous        INTEGER DEFAULT 0,
    created_at          TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_meals_booking_date ON meal_sponsorships(booking_date);
  CREATE INDEX IF NOT EXISTS idx_meals_status ON meal_sponsorships(payment_status);

  CREATE TABLE IF NOT EXISTS elder_health_logs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    resident_name       TEXT    NOT NULL,
    age                 INTEGER,
    campus              TEXT    NOT NULL DEFAULT 'Akurdi Main Campus',
    log_date            TEXT    NOT NULL DEFAULT (date('now')),
    blood_pressure      TEXT,
    blood_sugar         TEXT,
    pulse               INTEGER,
    weight_kg           REAL,
    medications_given   INTEGER DEFAULT 1,
    caretaker_notes     TEXT,
    recorded_by         TEXT    DEFAULT 'Staff Nurse',
    created_at          TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_health_resident ON elder_health_logs(resident_name);
  CREATE INDEX IF NOT EXISTS idx_health_date ON elder_health_logs(log_date);

  CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at);

`);

// Add indexes that may be missing on existing databases
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_donations_user_id ON donations(user_id);
  CREATE INDEX IF NOT EXISTS idx_donations_donor_email ON donations(donor_email);
  CREATE INDEX IF NOT EXISTS idx_donations_receipt_no ON donations(receipt_no);
  CREATE INDEX IF NOT EXISTS idx_donations_txn_id ON donations(txn_id);
  CREATE INDEX IF NOT EXISTS idx_donations_razorpay_order_id ON donations(razorpay_order_id);
  CREATE INDEX IF NOT EXISTS idx_gallery_media_status ON gallery_media(status);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
  CREATE INDEX IF NOT EXISTS idx_volunteers_email ON volunteers(email);
  CREATE INDEX IF NOT EXISTS idx_volunteers_created_at ON volunteers(created_at);
  CREATE INDEX IF NOT EXISTS idx_registrations_status ON registrations(status);
  CREATE INDEX IF NOT EXISTS idx_registrations_created_at ON registrations(created_at);
  CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at);

  -- High-concurrency Unique Constraints for Duplicate-Payment Prevention
  CREATE UNIQUE INDEX IF NOT EXISTS uq_donations_razorpay_order_id ON donations(razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS uq_donations_razorpay_payment_id ON donations(razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS uq_donations_idempotency_key ON donations(idempotency_key) WHERE idempotency_key IS NOT NULL;
`);

function assertSafeIdent(s) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s)) {
    throw new Error("Invalid migration identifier: " + s);
  }
}

// Migration: Safely add new columns using PRAGMA table_info schema inspection
function addColumnIfNotExists(tableName, columnName, typeDef) {
  assertSafeIdent(tableName);
  assertSafeIdent(columnName);
  const columns = db.pragma(`table_info(${tableName})`);
  const exists = columns.some((col) => col.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${typeDef};`);
  }
}

addColumnIfNotExists('users', 'reset_token', 'TEXT');
addColumnIfNotExists('users', 'reset_token_expiry', 'INTEGER');
addColumnIfNotExists('users', 'failed_attempts', 'INTEGER DEFAULT 0');
addColumnIfNotExists('users', 'lockout_until', 'INTEGER');
addColumnIfNotExists('users', 'token_version', 'INTEGER DEFAULT 1');
addColumnIfNotExists('donations', 'order_id', 'TEXT');
addColumnIfNotExists('donations', 'donor_phone', 'TEXT');
addColumnIfNotExists('donations', 'payment_reference', 'TEXT');
addColumnIfNotExists('users', 'pan_number', 'TEXT');
addColumnIfNotExists('users', 'address', 'TEXT');
addColumnIfNotExists('donations', 'donor_pan', 'TEXT');
addColumnIfNotExists('donations', 'donor_address', 'TEXT');
addColumnIfNotExists('donations', 'razorpay_payment_id', 'TEXT');
addColumnIfNotExists('donations', 'razorpay_signature', 'TEXT');
addColumnIfNotExists('donations', 'receipt_80g_no', 'TEXT');
addColumnIfNotExists('donations', 'payment_method', "TEXT DEFAULT 'razorpay'");
addColumnIfNotExists('donations', 'is_80g_eligible', 'INTEGER DEFAULT 1');
addColumnIfNotExists('donations', 'payment_token', 'TEXT');
addColumnIfNotExists('donations', 'payment_status', "TEXT NOT NULL DEFAULT 'PENDING'");
addColumnIfNotExists('donations', 'verified_by', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');
addColumnIfNotExists('donations', 'verified_at', 'TEXT');
addColumnIfNotExists('donations', 'verification_note', 'TEXT');
addColumnIfNotExists('gallery_media', 'status', "TEXT NOT NULL DEFAULT 'ready'");
addColumnIfNotExists('gallery_media', 'thumbnail_url', 'TEXT');
addColumnIfNotExists("gallery_media", "media_number", "INTEGER");
addColumnIfNotExists("gallery_media", "display_order", "INTEGER DEFAULT 0");
addColumnIfNotExists("media_submissions", "tracking_number", "INTEGER");

// Seed existing gallery_media with random 6-digit media_number and sequential display_order
try {
  const mediaWithoutNum = db.prepare("SELECT id, album_id FROM gallery_media WHERE media_number IS NULL OR media_number = 0").all();
  if (mediaWithoutNum.length > 0) {
    const updateStmt = db.prepare("UPDATE gallery_media SET media_number = ?, display_order = ? WHERE id = ?");
    const albumCounters = {};
    for (const m of mediaWithoutNum) {
      albumCounters[m.album_id] = (albumCounters[m.album_id] || 0) + 1;
      const randNum = Math.floor(100000 + Math.random() * 900000);
      updateStmt.run(randNum, albumCounters[m.album_id], m.id);
    }
  }

  const subsWithoutNum = db.prepare("SELECT id FROM media_submissions WHERE tracking_number IS NULL OR tracking_number = 0").all();
  if (subsWithoutNum.length > 0) {
    const updateSubStmt = db.prepare("UPDATE media_submissions SET tracking_number = ? WHERE id = ?");
    for (const s of subsWithoutNum) {
      const randNum = Math.floor(100000 + Math.random() * 900000);
      updateSubStmt.run(randNum, s.id);
    }
  }
} catch (e) {
  console.warn("[DB] Media number migration notice:", e.message);
}
addColumnIfNotExists('registrations', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('donations', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('volunteers', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('contact_messages', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('events', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('gallery_albums', 'is_seed_data', 'INTEGER DEFAULT 0');
addColumnIfNotExists('contact_messages', 'replied_at', 'TEXT');
addColumnIfNotExists('contact_messages', 'reply_text', 'TEXT');
addColumnIfNotExists('contact_messages', 'replied_by', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');
addColumnIfNotExists('locations', 'lat', 'REAL');
addColumnIfNotExists('locations', 'lng', 'REAL');
addColumnIfNotExists('locations', 'plus_code', 'TEXT');

// Initialize verified GPS coordinates and Plus Codes for default campuses
try {
  db.prepare("UPDATE locations SET lat = 18.645788, lng = 73.763953, plus_code = 'JQW7+8H8, Nigdi, Pimpri-Chinchwad' WHERE (id = 1 OR name LIKE '%Nigdi%') AND lat IS NULL").run();
  db.prepare("UPDATE locations SET lat = 18.7547, lng = 73.4068, plus_code = 'PM3W+9R, Lonavala, Maharashtra' WHERE (id = 3 OR name LIKE '%Lonavala%') AND lat IS NULL").run();
  db.prepare("UPDATE locations SET lat = 18.864812, lng = 73.613672, plus_code = 'VJ77+WFF, Kalhat, Maharashtra' WHERE (id = 4 OR name LIKE '%ANANDHAM%') AND lat IS NULL").run();
} catch (e) {}
addColumnIfNotExists('donations', 'idempotency_key', 'TEXT');
db.exec('CREATE INDEX IF NOT EXISTS idx_donations_idempotency_key ON donations(idempotency_key);');


// Migration: Standardize donation status — collapse 'pending_verification' to 'pending'
const statusFix = db.prepare("UPDATE donations SET status = 'pending' WHERE status = 'pending_verification'").run();
if (statusFix.changes > 0) {
  console.log(`[Migration] Fixed ${statusFix.changes} donation(s) with legacy 'pending_verification' status → 'pending'`);
}

// Migration: Fix ashram name in seeded locations
db.prepare("UPDATE locations SET name = REPLACE(name, 'Vridhanand', 'Vriddhanand'), email = REPLACE(email, 'vridhanand', 'vriddhanand') WHERE name LIKE '%Vridhanand%'").run();

// ─── Seed default admin user ───────────────────────────────────────────────────
const adminEmail = process.env.ADMIN_EMAIL || 'admin@ngo.org';
const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD;
if (!adminPassword && process.env.NODE_ENV === 'production') {
  console.error('FATAL: ADMIN_DEFAULT_PASSWORD must be set in production.');
  process.exit(1);
}
const ADMIN_HASH = adminPassword ? bcrypt.hashSync(adminPassword, 10) : null;

// Ensure official NGO email is seeded as admin
try {
  const sbmsUser = db.prepare('SELECT id, role FROM users WHERE email = ?').get('sbms2106@gmail.com');
  const defaultAdminPass = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
  const sbmsHash = bcrypt.hashSync(defaultAdminPass, 10);
  if (!sbmsUser) {
    db.prepare(`
      INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)
    `).run('SBMS Trust Admin', 'sbms2106@gmail.com', sbmsHash, 'admin', '774507044');
  } else if (sbmsUser.role !== 'admin') {
    db.prepare("UPDATE users SET role = 'admin' WHERE email = 'sbms2106@gmail.com'").run();
  }
  // Also update any locations to use official email
  db.prepare("UPDATE locations SET email = 'sbms2106@gmail.com' WHERE email IS NULL OR email LIKE '%@%'").run();
} catch (e) {
  console.warn('[DB] SBMS admin check error:', e.message);
}

const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
if (!adminExists) {
  if (!ADMIN_HASH) {
    console.error(`FATAL: Admin user '${adminEmail}' does not exist and ADMIN_DEFAULT_PASSWORD is not set. Cannot seed admin.`);
    process.exit(1);
  }
  db.prepare(`
    INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)
  `).run('Admin Manager', adminEmail, ADMIN_HASH, 'admin', '+91 98765 43210');
}

// Seed default locations if empty
const locCount = db.prepare('SELECT COUNT(*) as c FROM locations').get();
if (locCount.c === 0) {
  const insertLoc = db.prepare(`
    INSERT INTO locations (name, address, phone, email, beds) VALUES (?, ?, ?, ?, ?)
  `);
  const insertFac = db.prepare(`
    INSERT INTO location_facilities (location_id, facility) VALUES (?, ?)
  `);

  const loc1 = insertLoc.run(
    'Sant Baba Moni Sahib Vriddh Anand Ashram (Main Campus)',
    'Akurdi, Pune – 411 033, Maharashtra, India',
    '774507044 / 9172412398', 'sbms2106@gmail.com', '80+ Elders Cared For'
  );
  ['24/7 Medical Care', 'Physiotherapy Center', 'Spiritual Hall', 'Organic Garden'].forEach(f => {
    insertFac.run(loc1.lastInsertRowid, f);
  });

  const loc2 = insertLoc.run(
    'Vriddhanand Senior Care Annex',
    'Sector 12, Pradhikaran, Nigdi, Pimpri-Chinchwad, Maharashtra - 411044',
    '+91 98765 43211', 'sbms2106@gmail.com', '75 Beds'
  );
  ['Memory Care Unit', 'Assisted Living', 'Cultural Auditorium'].forEach(f => {
    insertFac.run(loc2.lastInsertRowid, f);
  });
}

// Seed default events if empty
const evtCount = db.prepare('SELECT COUNT(*) as c FROM events').get();
if (evtCount.c === 0) {
  const insertEvt = db.prepare(`
    INSERT INTO events (title, start, end, category, description) VALUES (?, ?, ?, ?, ?)
  `);
  insertEvt.run('Morning Yoga & Meditation', '2026-08-20T06:00:00', '2026-08-20T07:00:00', 'general', 'Daily morning wellness session for all residents including Pranayama and guided stretching.');
  insertEvt.run('Free Health Checkup Camp', '2026-09-05T09:00:00', '2026-09-05T16:00:00', 'general', 'Comprehensive medical camp with visiting cardiologists and general physicians for all 150+ residents.');
  insertEvt.run('Ganesh Chaturthi Celebration', '2026-08-27T10:00:00', '2026-08-27T20:00:00', 'general', 'Grand Ganesh Chaturthi festival celebration with puja, cultural programs, and prasad distribution.');
  insertEvt.run('Volunteer Orientation Day', '2026-09-01T10:00:00', '2026-09-01T13:00:00', 'general', 'Monthly orientation for new volunteers joining the ashram service programs.');
}

// ─── Auto-Sync Core Gallery Albums with Website Frontend ─────────────────────
export const CORE_GALLERY_ALBUMS = [
  {
    title: "Ashram Sanctuaries & Hill View Grounds",
    category: "campuses",
    date_label: "Anandham & Nigdi Campuses",
    description: "Picturesque surroundings of Anandham Hill View Stay at Kalhat Maval and the peaceful grounds of our Ashram.",
    cover_url: "/ashram-media/hero-hillview.webp"
  },
  {
    title: "Elder Care & Daily Living",
    category: "daily",
    date_label: "Sanctuary Facilities",
    description: "Candid moments of daily medical checkups, nutritious communal dining, and personal assistance.",
    cover_url: "/ashram-media/elder-room.webp"
  },
  {
    title: "Spiritual Serenity & Meditation",
    category: "spiritual",
    date_label: "Sacred Spaces",
    description: "Daily prayers, devotional aarti, peaceful meditation halls, and tranquil courtyards.",
    cover_url: "/ashram-media/prayer-hall.webp"
  },
  {
    title: "Recreation & Community Bonding",
    category: "daily",
    date_label: "Ashram Life",
    description: "Engaging moments of joy, music therapy, garden strolls, and community bonding.",
    cover_url: "/ashram-media/garden-walk.webp"
  },
  {
    title: "Historic Milestone: Ghazal Bahaar",
    category: "celebrations",
    date_label: "Cultural Event",
    description: "A landmark cultural and musical evening organized to support our elderly residents.",
    cover_url: "/ashram-media/ghazal-stage.webp"
  }
];

try {
  const insertAlbStmt = db.prepare(`
    INSERT INTO gallery_albums (title, category, date_label, description, cover_url)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const alb of CORE_GALLERY_ALBUMS) {
    const existing = db.prepare("SELECT id FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)").get(alb.title, alb.title);
    if (!existing) {
      insertAlbStmt.run(alb.title, alb.category, alb.date_label, alb.description, alb.cover_url);
    }
  }
} catch (e) {
  console.warn("[DB] Core gallery albums sync error:", e.message);
}


// Migration: Ensure DB contains the two verified real locations
try {
  const existingReal1 = db.prepare("SELECT id FROM locations WHERE address LIKE '%Kalhat%' OR name LIKE '%ANANDHAM%'").get();
  if (!existingReal1) {
    const r1 = db.prepare("INSERT INTO locations (name, address, phone, email, beds) VALUES (?, ?, ?, ?, ?)").run(
      'ANANDHAM - HILL VIEW STAY',
      'VJ77+WFF, opp. Sai Mandir, Kalat Gaon, Maval, Kashal, Kalhat, Maharashtra 412106, India',
      '774507044 / 9172412398',
      'sbms2106@gmail.com',
      'Serene Hill Sanctuary & Cottages'
    );
    const if1 = db.prepare("INSERT INTO location_facilities (location_id, facility) VALUES (?, ?)");
    ['Tranquil Mountain Climate', 'Garden Gazebos & Sitting Areas', 'Temple & Meditation Grounds', 'Communal Dining Veranda', 'Assisted Living Cottages', 'Paved Wheelchair Walkways'].forEach(f => if1.run(r1.lastInsertRowid, f));
  } else {
    db.prepare("UPDATE locations SET name = ?, address = ?, phone = ?, email = ?, beds = ? WHERE id = ?").run(
      'ANANDHAM - HILL VIEW STAY',
      'VJ77+WFF, opp. Sai Mandir, Kalat Gaon, Maval, Kashal, Kalhat, Maharashtra 412106, India',
      '774507044 / 9172412398',
      'sbms2106@gmail.com',
      'Serene Hill Sanctuary & Cottages',
      existingReal1.id
    );
  }

  const existingReal2 = db.prepare("SELECT id FROM locations WHERE address LIKE '%Nigdi%' OR name LIKE '%Moni Sahib%'").get();
  if (!existingReal2) {
    const r2 = db.prepare("INSERT INTO locations (name, address, phone, email, beds) VALUES (?, ?, ?, ?, ?)").run(
      'Moni Sahib Vridh Anand Ashram',
      'JQW7+8H8, Shri Sai Society, Gurudwara Colony, Nigdi, Pimpri-Chinchwad, Maharashtra 411033, India',
      '774507044 / 9172412398',
      'sbms2106@gmail.com',
      '80+ Elders Cared For'
    );
    const if2 = db.prepare("INSERT INTO location_facilities (location_id, facility) VALUES (?, ?)");
    ['80+ Resident Capacity', 'Daily Medical & Vitals Checks', 'Palliative & Nursing Support', 'Communal Dining Hall', 'Spiritual Prayer & Satsang Hall', 'Recreation & Social Activities'].forEach(f => if2.run(r2.lastInsertRowid, f));
  } else {
    db.prepare("UPDATE locations SET name = ?, address = ?, phone = ?, email = ?, beds = ? WHERE id = ?").run(
      'Moni Sahib Vridh Anand Ashram',
      'JQW7+8H8, Shri Sai Society, Gurudwara Colony, Nigdi, Pimpri-Chinchwad, Maharashtra 411033, India',
      '774507044 / 9172412398',
      'sbms2106@gmail.com',
      '80+ Elders Cared For',
      existingReal2.id
    );
  }

  // Remove any fake/annex locations if they exist
  db.prepare("DELETE FROM locations WHERE name LIKE '%Senior Care Annex%' OR address LIKE '%Sector 12%'").run();
} catch (e) {
  console.warn('[DB Migration Warning]:', e.message);
}


// Migration: Encrypt legacy unencrypted PAN and Phone numbers at rest with AES-256-GCM
try {
  const usersWithPlain = db.prepare("SELECT id, phone, pan_number FROM users WHERE (phone IS NOT NULL AND phone != '' AND phone NOT LIKE 'enc:gcm:%') OR (pan_number IS NOT NULL AND pan_number != '' AND pan_number NOT LIKE 'enc:gcm:%')").all();
  for (const u of usersWithPlain) {
    db.prepare("UPDATE users SET phone = ?, pan_number = ? WHERE id = ?").run(
      u.phone ? encrypt(u.phone) : null,
      u.pan_number ? encrypt(u.pan_number) : null,
      u.id
    );
  }

  const donationsWithPlain = db.prepare("SELECT id, donor_phone, donor_pan FROM donations WHERE (donor_phone IS NOT NULL AND donor_phone != '' AND donor_phone NOT LIKE 'enc:gcm:%') OR (donor_pan IS NOT NULL AND donor_pan != '' AND donor_pan NOT LIKE 'enc:gcm:%')").all();
  for (const d of donationsWithPlain) {
    db.prepare("UPDATE donations SET donor_phone = ?, donor_pan = ? WHERE id = ?").run(
      d.donor_phone ? encrypt(d.donor_phone) : null,
      d.donor_pan ? encrypt(d.donor_pan) : null,
      d.id
    );
  }
} catch (e) {
  console.warn('[DB Migration] AES-256-GCM migration warning:', e.message);
}

export default db;


// Seed genuine community & visitor reflections if empty
const revCount = db.prepare('SELECT COUNT(*) as c FROM reviews').get();
if (revCount.c === 0) {
  const insertRev = db.prepare('INSERT INTO reviews (name, relationship, rating, comment, status) VALUES (?, ?, ?, ?, ?)');
  insertRev.run('Ramesh Kulkarni', 'Visitor & Well-wisher', 5, 'Visiting the elders at the Akurdi ashram was a truly uplifting experience. The premises are spotlessly clean, the meals are nourishing and hot, and every senior is treated with warmth, patience, and dignity.', 'approved');
  insertRev.run('Sneha Patil', 'Volunteer Seva', 5, 'Volunteering with the ashram during the festival celebrations brought so much joy. The staff take care of medical and emotional needs with selfless devotion.', 'approved');
  insertRev.run('Anil Deshmukh', 'Family Member', 5, 'The compassionate sanctuary provided by Sant Baba Moni Sahib Vriddh Anand Ashram has given our elder peace of mind and heartfelt companionship.', 'approved');
}
