#!/usr/bin/env bash
set -e

echo "=== 1. Pulling latest code from GitHub ==="
cd /var/www/ashram
# Stash any local uncommitted files or permission changes to guarantee clean pull
git stash 2>/dev/null || true
git pull origin main

echo "=== 2. Setting permissions ==="
sudo chown -R ubuntu:ubuntu /var/www/ashram
sudo chmod 775 /var/www/ashram/server
sudo chmod 664 /var/www/ashram/server/db.sqlite* 2>/dev/null || true

echo "=== 3. Building Frontend ==="
NODE_OPTIONS="--max-old-space-size=1024" npm run build

# Ensure Bing verification file is always in dist
if [ -f "public/BingSiteAuth.xml" ]; then
  cp public/BingSiteAuth.xml dist/BingSiteAuth.xml
fi

echo "=== 4. Reloading Backend on PM2 ==="
# Stop old process and restart cleanly under ubuntu user and root
sudo fuser -k 4000/tcp 2>/dev/null || true
sleep 1

# Try restarting as ubuntu user first (default on Lightsail)
if sudo -u ubuntu pm2 restart ashram-backend --update-env 2>/dev/null; then
  echo "✓ Restarted ashram-backend under user ubuntu"
elif sudo -u ubuntu pm2 start server/index.js --name ashram-backend --update-env 2>/dev/null; then
  echo "✓ Started ashram-backend under user ubuntu"
elif pm2 restart ashram-backend --update-env 2>/dev/null; then
  echo "✓ Restarted ashram-backend under current user"
elif sudo pm2 restart ashram-backend --update-env 2>/dev/null; then
  echo "✓ Restarted ashram-backend under root"
else
  echo "Starting fresh PM2 process..."
  sudo -u ubuntu pm2 start server/index.js --name ashram-backend --update-env || pm2 start server/index.js --name ashram-backend --update-env
fi

sudo -u ubuntu pm2 save 2>/dev/null || pm2 save 2>/dev/null || true

echo "=== 5. Reloading Nginx ==="
sudo bash scripts/setup-nginx-ssl.sh

echo "=== 6. Health Check & Verification ==="
sleep 2
HEALTH_RES=$(curl -s http://127.0.0.1:4000/api/health || true)
echo "Backend Health: $HEALTH_RES"

if [[ "$HEALTH_RES" == *"ok"* ]]; then
  echo "=== SUCCESS: Latest code deployed and live! ==="
else
  echo "⚠️ Warning: Health check did not return OK. Checking PM2 status..."
  sudo -u ubuntu pm2 status || pm2 status || true
fi
