import fs from "fs";
import path from "path";
import db from "../db.js";
import logger from "../utils/logger.js";

const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve("server/uploads");
const PENDING_DIR = path.join(UPLOADS_DIR, "submissions", "pending");

const MAX_STORAGE_MB = parseInt(process.env.MAX_STORAGE_MB || "3072", 10);
const MAX_PENDING_STORAGE_MB = parseInt(process.env.MAX_PENDING_STORAGE_MB || "500", 10);

function calculateFolderSize(folderPath) {
  let total = 0;
  if (!fs.existsSync(folderPath)) return 0;
  try {
    const entries = fs.readdirSync(folderPath, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(folderPath, entry.name);
      if (entry.isDirectory()) {
        total += calculateFolderSize(full);
      } else if (entry.isFile()) {
        try {
          total += fs.statSync(full).size;
        } catch {}
      }
    }
  } catch {}
  return total;
}

export function pruneExpiredPendingSubmissions() {
  try {
    const rows = db.prepare(
      "SELECT id, storage_path, thumbnail_path, original_filename, submitted_at FROM media_submissions WHERE status = 'PENDING' AND datetime(submitted_at) < datetime('now', '-2 days')"
    ).all();

    if (rows && rows.length > 0) {
      logger.info(`[MediaCleanup] Found ${rows.length} pending unapproved submission(s) older than 48h to prune.`);
      const updateStmt = db.prepare(
        "UPDATE media_submissions SET status = 'EXPIRED', admin_note = 'Automatically pruned after 48h unapproved to preserve SSD storage.', reviewed_at = datetime('now') WHERE id = ?"
      );
      for (const row of rows) {
        if (row.storage_path && fs.existsSync(row.storage_path)) {
          try {
            fs.unlinkSync(row.storage_path);
            logger.info(`[MediaCleanup] Deleted expired file: ${row.storage_path}`);
          } catch (e) {
            logger.warn(`[MediaCleanup] Failed to unlink ${row.storage_path}: ${e.message}`);
          }
        }
        if (row.thumbnail_path && fs.existsSync(row.thumbnail_path)) {
          try { fs.unlinkSync(row.thumbnail_path); } catch {}
        }
        updateStmt.run(row.id);
      }
    }

    if (fs.existsSync(PENDING_DIR)) {
      const files = fs.readdirSync(PENDING_DIR);
      const now = Date.now();
      const TWO_DAYS_MS = 48 * 60 * 60 * 1000;
      for (const f of files) {
        if (f.startsWith("approved_") || f.includes("VA-ADM-")) continue;
        const full = path.join(PENDING_DIR, f);
        try {
          const stats = fs.statSync(full);
          if (now - stats.mtimeMs > TWO_DAYS_MS) {
            fs.unlinkSync(full);
            logger.info(`[MediaCleanup] Pruned orphaned pending file: ${f}`);
          }
        } catch {}
      }
    }
  } catch (err) {
    logger.error(`[MediaCleanup Error]: ${err.message}`);
  }
}

export function getStorageUsage() {
  const totalBytes = calculateFolderSize(UPLOADS_DIR);
  const pendingBytes = calculateFolderSize(PENDING_DIR);
  const totalMb = parseFloat((totalBytes / (1024 * 1024)).toFixed(2));
  const pendingMb = parseFloat((pendingBytes / (1024 * 1024)).toFixed(2));
  return {
    totalBytes,
    totalMb,
    maxMb: MAX_STORAGE_MB,
    pendingBytes,
    pendingMb,
    maxPendingMb: MAX_PENDING_STORAGE_MB,
    isTotalFull: totalMb >= MAX_STORAGE_MB,
    isPendingFull: pendingMb >= MAX_PENDING_STORAGE_MB
  };
}

export function initMediaCleanupService() {
  setTimeout(() => { pruneExpiredPendingSubmissions(); }, 15000);
  setInterval(() => { pruneExpiredPendingSubmissions(); }, 60 * 60 * 1000);
  logger.info(`[MediaCleanup] Initialized 48-hour unapproved media pruning service (Pending pool: ${MAX_PENDING_STORAGE_MB}MB, Total pool: ${MAX_STORAGE_MB}MB).`);
}

export default { pruneExpiredPendingSubmissions, getStorageUsage, initMediaCleanupService };
