#!/usr/bin/env bash
set -e

echo "=== 1. Verifying SSL Certificate & Key ==="
mkdir -p /etc/ssl/cloudflare
chmod 700 /etc/ssl/cloudflare

if [ ! -f /etc/ssl/cloudflare/cert.pem ] || [ ! -f /etc/ssl/cloudflare/key.pem ]; then
  echo "⚠️  Cloudflare Origin CA cert.pem or key.pem not found in /etc/ssl/cloudflare/"
  echo "Please install Cloudflare Origin Certificate into /etc/ssl/cloudflare/cert.pem and key.pem"
  exit 1
fi

chmod 644 /etc/ssl/cloudflare/cert.pem
chmod 600 /etc/ssl/cloudflare/key.pem

echo "=== 2. Configuring Production Nginx for A+ Security Headers ==="
cat << 'NGINX_EOF' > /etc/nginx/sites-available/default
# Vriddhanand Ashram — Production Nginx Configuration
# Mozilla Observatory A+ Grade Security & Cloudflare Full Strict SSL

# HTTP Server — Auto Redirect to HTTPS
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Content-Type-Options "nosniff" always;
    server_name monibabaashram.org www.monibabaashram.org 43.204.179.112;
    server_tokens off;

    # Let Cloudflare proxy pass or redirect directly to HTTPS
    location / {
        return 301 https://$host$request_uri;
    }
}

# HTTPS Server — Strict SSL & Comprehensive Security Headers
server {
    listen 443 ssl default_server;
    listen [::]:443 ssl default_server;
    server_name monibabaashram.org www.monibabaashram.org 43.204.179.112;
    server_tokens off;

    ssl_certificate /etc/ssl/cloudflare/cert.pem;
    ssl_certificate_key /etc/ssl/cloudflare/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Maximum Upload Size for Videos and Images
    client_max_body_size 100M;

    # Gzip Compression for Ultra-Fast Mobile & Laptop Page Loading (Minimal AWS CPU)
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 5;
    gzip_min_length 256;
    gzip_types
        text/plain
        text/css
        text/javascript
        application/javascript
        application/json
        application/x-javascript
        text/xml
        application/xml
        application/xml+rss
        image/svg+xml;

    # Root HTML & Fallback Location
    location = /index.html {
        root /var/www/ashram/dist;
        add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
        add_header Pragma "no-cache" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Permissions-Policy "camera=(), microphone=(), geolocation=(self)" always;
        add_header Cross-Origin-Opener-Policy "same-origin-allow-popups" always;
        add_header Cross-Origin-Resource-Policy "same-origin" always;
        add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://accounts.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://checkout.razorpay.com https://cdn.razorpay.com https://*.razorpay.com https://*.razorpay.in https://maps.googleapis.com https://static.cloudflareinsights.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https: https://*.razorpay.com https://*.razorpay.in; media-src 'self' blob: https:; connect-src 'self' https://www.google.com/recaptcha/ https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://*.razorpay.in https://maps.googleapis.com https://accounts.google.com https://www.googleapis.com https://*.sentry.io https://*.ingest.de.sentry.io https://*.ingest.sentry.io; frame-src 'self' https://accounts.google.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://*.razorpay.in https://www.google.com https://maps.google.com https://*.google.com https://recaptcha.google.com https://www.youtube-nocookie.com https://www.youtube.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self';" always;
        expires -1;
    }

    # Service Worker (Never Cache so mobile browsers receive instant updates)
    location = /sw.js {
        root /var/www/ashram/dist;
        add_header Cache-Control "no-cache, no-store, must-revalidate, max-age=0" always;
        add_header Pragma "no-cache" always;
        expires -1;
    }

    # Static Assets (Immutable Cache + Security Headers)
    location /assets/ {
        root /var/www/ashram/dist;
        try_files $uri =404;
        expires 1y;
        add_header Cache-Control "public, immutable";
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    }

    # SPA Routing (All paths route to index.html with Full Security Headers)
    location / {
        root /var/www/ashram/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Permissions-Policy "camera=(), microphone=(), geolocation=(self)" always;
        add_header Cross-Origin-Opener-Policy "same-origin-allow-popups" always;
        add_header Cross-Origin-Resource-Policy "same-origin" always;
        add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://accounts.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://checkout.razorpay.com https://cdn.razorpay.com https://*.razorpay.com https://*.razorpay.in https://maps.googleapis.com https://static.cloudflareinsights.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https: https://*.razorpay.com https://*.razorpay.in; media-src 'self' blob: https:; connect-src 'self' https://www.google.com/recaptcha/ https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://*.razorpay.in https://maps.googleapis.com https://accounts.google.com https://www.googleapis.com https://*.sentry.io https://*.ingest.de.sentry.io https://*.ingest.sentry.io; frame-src 'self' https://accounts.google.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://*.razorpay.in https://www.google.com https://maps.google.com https://*.google.com https://recaptcha.google.com https://www.youtube-nocookie.com https://www.youtube.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self';" always;
    }

    # API Proxy to Express Backend (Port 4000)
    location /api/ {
        client_max_body_size 100M;
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_pass http://127.0.0.1:4000;
        proxy_hide_header X-Powered-By;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header CF-Connecting-IP $http_cf_connecting_ip;
        proxy_set_header CF-Ray $http_cf_ray;
        proxy_set_header CF-IPCountry $http_cf_ipcountry;
        proxy_cache_bypass $http_upgrade;
    }

    # Uploads Directory
    location /uploads/ {
        alias /var/www/ashram/server/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    }
}
NGINX_EOF

echo "=== 3. Testing and Restarting Nginx ==="
nginx -t
systemctl daemon-reload 2>/dev/null || true
systemctl restart nginx

echo "=== 4. Testing Local HTTPS Connectivity ==="
curl -k -s -o /dev/null -w "HTTPS Status: %{http_code}\n" https://127.0.0.1/api/health
echo "=== Nginx A+ Security Configuration Complete! ==="
