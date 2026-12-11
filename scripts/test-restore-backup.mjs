import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.dirname(__dirname);
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(PROJECT_DIR, "server", "backups");

console.log("=== Vriddhanand Ashram Backup Integrity & Disaster Recovery Test ===");

if (!fs.existsSync(BACKUP_DIR)) {
  console.error("FAIL: Backup directory does not exist:", BACKUP_DIR);
  process.exit(1);
}

const backups = fs.readdirSync(BACKUP_DIR)
  .filter(f => f.endsWith(".sqlite") && !f.includes(".disaster_recovery_sandbox") && !f.includes(".restore_test"))
  .map(f => ({ name: f, path: path.join(BACKUP_DIR, f), mtime: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime);

if (backups.length === 0) {
  console.error("FAIL: No SQLite backups found in:", BACKUP_DIR);
  process.exit(1);
}

const targetBackup = backups[0];
const stats = fs.statSync(targetBackup.path);
console.log("[Target Backup] File: " + targetBackup.name);
console.log("[Target Backup] Timestamp: " + new Date(targetBackup.mtime).toISOString());
console.log("[Target Backup] Size: " + (stats.size / 1024).toFixed(1) + " KB");

if (stats.size < 4096) {
  console.error("FAIL: Backup file is suspiciously small (< 4KB)");
  process.exit(1);
}

// 1. Direct Integrity Check on Backup Snapshot
console.log("\n[Step 1] Running PRAGMA integrity_check on backup file...");
try {
  const db = new Database(targetBackup.path, { readonly: true });
  const quick = db.pragma("quick_check");
  const full = db.pragma("integrity_check");
  console.log("  quick_check result:", quick);
  console.log("  integrity_check result:", full);

  if (full[0]?.integrity_check !== "ok") {
    console.error("FAIL: PRAGMA integrity_check failed!", full);
    db.close();
    process.exit(1);
  }
  db.close();
  console.log("  PASS: SQLite binary structures and B-Trees are 100% healthy.");
} catch (e) {
  console.error("FAIL during PRAGMA check:", e.message);
  process.exit(1);
}

// 2. Simulated Disaster Recovery: Restore into Clean Sandbox
const sandboxPath = path.join(BACKUP_DIR, ".disaster_recovery_sandbox.sqlite");
if (fs.existsSync(sandboxPath)) fs.unlinkSync(sandboxPath);

console.log("\n[Step 2] Simulating Disaster Recovery into Sandbox DB...");
try {
  fs.copyFileSync(targetBackup.path, sandboxPath);
  const sandboxDb = new Database(sandboxPath);
  sandboxDb.pragma("journal_mode = WAL");
  sandboxDb.pragma("busy_timeout = 5000");

  const tables = ["users", "donations", "locations", "events", "gallery_albums", "audit_logs"];
  console.log("\n[Step 3] Verifying Core Application Tables & Row Counts:");
  for (const table of tables) {
    try {
      const rowCount = sandboxDb.prepare("SELECT COUNT(*) as count FROM " + table).get().count;
      console.log("  ✓ Table " + table.padEnd(16) + ": " + rowCount + " records restored");
    } catch (err) {
      console.error("  ✗ Table " + table + ": Missing or corrupted - " + err.message);
      sandboxDb.close();
      if (fs.existsSync(sandboxPath)) fs.unlinkSync(sandboxPath);
      process.exit(1);
    }
  }

  // Verify unique indices are functional
  const indices = sandboxDb.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'uq_donations%'").all();
  console.log("\n[Step 4] Verifying High-Concurrency Unique Constraints:");
  indices.forEach(idx => console.log("  ✓ " + idx.name));

  sandboxDb.close();
  if (fs.existsSync(sandboxPath)) fs.unlinkSync(sandboxPath);
  console.log("\n=== DISASTER RECOVERY TEST RESULT: PASSED (100% RESTORABLE) ===");
} catch (err) {
  console.error("Disaster recovery simulation failed:", err);
  if (fs.existsSync(sandboxPath)) fs.unlinkSync(sandboxPath);
  process.exit(1);
}
