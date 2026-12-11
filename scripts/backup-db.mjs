import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.dirname(__dirname);
const DB_PATH = process.env.DB_PATH || path.join(PROJECT_DIR, "server", "db.sqlite");
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(PROJECT_DIR, "server", "backups");

fs.mkdirSync(BACKUP_DIR, { recursive: true });

if (!fs.existsSync(DB_PATH)) {
  console.error("ERROR: Database file not found at", DB_PATH);
  process.exit(1);
}

const finalBackupFile = path.join(BACKUP_DIR, "vriddhanand_latest_backup.sqlite");
const tempBackupFile = path.join(BACKUP_DIR, "vriddhanand_backup.tmp");

console.log(`[Single-Backup] Creating single rolling backup: ${DB_PATH} -> ${finalBackupFile}`);

try {
  // Clean up any stale temp file
  if (fs.existsSync(tempBackupFile)) {
    try { fs.unlinkSync(tempBackupFile); } catch (e) {}
  }

  // 1. Hot backup to temporary file
  const src = new Database(DB_PATH, { readonly: true });
  await src.backup(tempBackupFile);
  src.close();

  const stats = fs.statSync(tempBackupFile);
  if (!stats.size || stats.size < 4096) {
    throw new Error(`Backup file suspiciously small (${stats.size} bytes)`);
  }

  // 2. Atomic swap to replace the single backup
  fs.renameSync(tempBackupFile, finalBackupFile);
  console.log(`[Single-Backup] Atomic swap complete: ${finalBackupFile} (${(stats.size / 1024).toFixed(1)} KB)`);

  // 3. Strict single-backup enforcement: delete all other backup files to protect SSD space
  const files = fs.readdirSync(BACKUP_DIR);
  let purgedCount = 0;
  for (const f of files) {
    if (f !== "vriddhanand_latest_backup.sqlite") {
      try {
        fs.unlinkSync(path.join(BACKUP_DIR, f));
        purgedCount++;
      } catch (e) {}
    }
  }

  console.log(`[Single-Backup] SSD Protection Active: Purged ${purgedCount} old backups. Exactly 1 primary backup preserved.`);
} catch (err) {
  console.error(`[Single-Backup Error] Failed: ${err.message}`);
  if (fs.existsSync(tempBackupFile)) {
    try { fs.unlinkSync(tempBackupFile); } catch (e) {}
  }
  process.exit(1);
}
