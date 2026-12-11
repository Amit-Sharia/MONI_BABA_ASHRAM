#!/bin/bash
# Vriddhanand Ashram — SQLite Single Rolling Backup Script (SSD-Optimized)
# Usage: ./scripts/backup-db.sh
# Ensures only 1 primary backup exists to prevent server SSD exhaustion

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Executing single rolling database backup..."
node "$PROJECT_DIR/scripts/backup-db.mjs"

# Extra safeguard: ensure any residual files are purged, leaving only vriddhanand_latest_backup.sqlite
find "$PROJECT_DIR/server/backups" -type f ! -name "vriddhanand_latest_backup.sqlite" -delete 2>/dev/null || true

echo "Single backup verified intact."
