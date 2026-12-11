import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import db from "../db.js";
import logger from "../utils/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, "..", "..");
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(PROJECT_DIR, "server", "backups");

/**
 * Automated SQLite Database Maintenance Watchdog
 * - Truncates WAL files to prevent disk bloat
 * - Checks B-Tree integrity
 * - Reclaims fragmented space via incremental vacuum
 * - Optimizes query planner indices
 */
export function runDatabaseMaintenance() {
  try {
    logger.info("[DatabaseMaintenance] Running scheduled self-healing & maintenance...");

    // 1. WAL Checkpoint (TRUNCATE) — flushes WAL journal to main DB file & resets WAL to 0 bytes
    const walRes = db.pragma("wal_checkpoint(TRUNCATE)");
    logger.debug({ walCheckpoint: walRes }, "[DatabaseMaintenance] WAL checkpoint complete");

    // 2. Fast Integrity Check
    const checkRes = db.pragma("quick_check");
    const isOk = Array.isArray(checkRes) ? checkRes[0]?.quick_check === "ok" : checkRes === "ok";
    if (isOk) {
      logger.info("[DatabaseMaintenance] Database B-tree integrity verified: OK");
    } else {
      logger.error({ integrityResult: checkRes }, "[DatabaseMaintenance] CRITICAL: Integrity check detected anomalies!");
    }

    // 3. Incremental vacuum to reclaim deleted space without blocking active reads
    db.pragma("incremental_vacuum(500)");

    // 4. Update SQLite internal query optimizer statistics
    db.pragma("optimize");

    logger.info("[DatabaseMaintenance] Automated database maintenance finished successfully.");
    return { success: true, integrity: isOk ? "ok" : "warning" };
  } catch (err) {
    logger.error(`[DatabaseMaintenance] Maintenance error: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Create a live hot backup without locking the database
 */
/**
 * Create a live hot backup without locking the database.
 * Strict Single-Backup Policy: Maintains strictly ONE primary rolling backup snapshot
 * to prevent server SSD exhaustion while ensuring zero corruption via atomic file rename.
 */
export async function createDatabaseBackup() {
  const finalBackupFile = path.join(BACKUP_DIR, "vriddhanand_latest_backup.sqlite");
  const tempBackupFile = path.join(BACKUP_DIR, "vriddhanand_backup.tmp");

  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });

    // Clean up any stale temporary files from previous interrupted runs
    if (fs.existsSync(tempBackupFile)) {
      try { fs.unlinkSync(tempBackupFile); } catch (e) {}
    }

    logger.info(`[BackupService] Starting atomic hot backup to temporary stage: ${tempBackupFile}...`);
    await db.backup(tempBackupFile);

    const stats = fs.statSync(tempBackupFile);
    if (!stats.size || stats.size < 4096) {
      throw new Error(`Backup file is suspiciously small (${stats.size} bytes). Aborting swap.`);
    }

    // Atomic swap: replace destination in a single POSIX operation
    fs.renameSync(tempBackupFile, finalBackupFile);
    const sizeKB = (stats.size / 1024).toFixed(1);
    logger.info(`[BackupService] Atomic backup swap successful: ${finalBackupFile} (${sizeKB} KB)`);

    // Strict single backup policy: delete ANY other legacy backup files to protect SSD disk space
    const allFiles = fs.readdirSync(BACKUP_DIR);
    for (const f of allFiles) {
      const fullPath = path.join(BACKUP_DIR, f);
      if (f !== "vriddhanand_latest_backup.sqlite" && (f.endsWith(".sqlite") || f.endsWith(".tmp") || f.endsWith("-wal") || f.endsWith("-shm"))) {
        try {
          fs.unlinkSync(fullPath);
          logger.info(`[BackupService] Purged older backup to save SSD space: ${f}`);
        } catch (e) {
          logger.warn(`[BackupService] Could not remove old file ${f}: ${e.message}`);
        }
      }
    }

    // Run quick maintenance right after hot backup
    runDatabaseMaintenance();

    return { success: true, backupFile: finalBackupFile, sizeKB };
  } catch (err) {
    logger.error(`[BackupService] Database backup error: ${err.message}`);
    // Safe error handling: ensure temp file is cleaned up so SSD is never clogged
    if (fs.existsSync(tempBackupFile)) {
      try { fs.unlinkSync(tempBackupFile); } catch (e) {}
    }
    return { success: false, error: err.message };
  }
}

/**
 * Start automated background backup & maintenance timers
 */
export function initAutomatedBackups() {
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  const SIX_HOURS = 6 * 60 * 60 * 1000;

  // Initial maintenance & backup (delayed by 1 minute to avoid startup contention)
  setTimeout(() => {
    runDatabaseMaintenance();
    createDatabaseBackup().catch((err) => logger.error(`[BackupService] Initial backup failed: ${err.message}`));
  }, 60 * 1000);

  // Periodic WAL & index maintenance every 6 hours
  setInterval(() => {
    runDatabaseMaintenance();
  }, SIX_HOURS);

  // Periodic full hot backups every 24 hours
  setInterval(() => {
    createDatabaseBackup().catch((err) => logger.error(`[BackupService] Scheduled backup failed: ${err.message}`));
  }, TWENTY_FOUR_HOURS);

  logger.info("[BackupService] Automated database backups (24h) & maintenance watchdog (6h) initialized");
}

export default {
  createDatabaseBackup,
  runDatabaseMaintenance,
  initAutomatedBackups
};
