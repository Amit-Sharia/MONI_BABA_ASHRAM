#!/usr/bin/env bash
set -e

echo "=== 1. Checking Production .env ==="
if [ ! -f /var/www/ashram/.env ]; then
  if [ -f /var/www/ashram/.env.production.example ]; then
    echo "Creating /var/www/ashram/.env from template..."
    cp /var/www/ashram/.env.production.example /var/www/ashram/.env
    echo "⚠️  Please configure your production secrets in /var/www/ashram/.env"
  else
    echo "❌ /var/www/ashram/.env not found. Please create it with production secrets."
    exit 1
  fi
fi

# Sync to server/.env and root .env.production
cp /var/www/ashram/.env /var/www/ashram/server/.env
cp /var/www/ashram/.env /var/www/ashram/.env.production
chmod 600 /var/www/ashram/.env /var/www/ashram/server/.env /var/www/ashram/.env.production

echo "=== 2. Rebuilding Frontend with Production Environment ==="
cd /var/www/ashram
NODE_OPTIONS="--max-old-space-size=1024" npm run build

echo "=== 3. Starting Backend on PM2 ==="
pm2 delete ashram-backend 2>/dev/null || true
pm2 start server/index.js --name "ashram-backend" --max-memory-restart 350M
pm2 save

echo "=== 4. Reloading Nginx ==="
bash scripts/setup-nginx-ssl.sh

echo "=== 5. Health Check ==="
sleep 2
curl -i http://127.0.0.1:4000/api/health
echo ""
echo "=== Production Environment Successfully Synchronized! ==="
