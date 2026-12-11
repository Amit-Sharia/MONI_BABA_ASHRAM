# Vriddhanand Ashram — Deployment Guide

## Architecture
- **Frontend**: React 19 + Vite 8 (builds to static files in `dist/`)
- **Backend**: Express 5 (serves API + built frontend in production)
- **Database**: SQLite via better-sqlite3 (file-based, zero config)
- **Auth**: JWT (jsonwebtoken + bcryptjs)
- **Payments**: - **File Uploads**: Multer + Sharp (stored in `UPLOADS_DIR`)

## Full Environment Variable Reference

### Backend — Railway (set in Railway → Variables)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | **Yes** | `development` | Must be `production` on Railway |
| `PORT` | No | `4000` | Railway assigns this dynamically; fallback for local |
| `HOST` | No | `0.0.0.0` | Bind address; Railway needs `0.0.0.0` (already set in Dockerfile) |
| `JWT_SECRET` | **Yes** | — | Generate with `openssl rand -hex 32` |
| `ADMIN_EMAIL` | No | `admin@ngo.org` | Admin login email |
| `ADMIN_DEFAULT_PASSWORD` | **Yes** | — | Secure initial admin password |
| `DB_PATH` | **Yes** | — | SQLite file on Railway volume: `/app/data/db.sqlite` |
| `UPLOADS_DIR` | **Yes** | — | Upload dir on Railway volume: `/app/data/uploads` |
| `ALLOWED_ORIGIN` | **Yes** | — | Comma-separated CORS origins (e.g. `https://your-app.vercel.app`) |
| `ALLOW_DB_BACKUP` | No | `false` | Enable admin DB backup download |
| `LOG_LEVEL` | No | `info` | pino log level (`fatal`\|`error`\|`warn`\|`info`\|`debug`\|`trace`) |
| `REDIS_HOST` / `REDIS_PORT` | No | `127.0.0.1` / `6379` | Optional Redis for background video transcoding; without Redis, videos are served as-uploaded |

### Backend — Optional: 
| Variable | Required | Description |
|----------|----------|-------------|
| `| `| `
### Backend — Optional: SMTP (Email Receipts)

| Variable | Required | Description |
|----------|----------|-------------|
| `SMTP_HOST` | No | SMTP server (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | No | SMTP port (e.g. `587`) |
| `SMTP_USER` | No | SMTP username |
| `SMTP_PASS` | No | SMTP password/app password |
| `SMTP_FROM` | No | Sender name and email |
| `ADMIN_EMAIL` | No | Reply-to address for receipt emails |

### Frontend — Vercel (set in Vercel → Environment Variables)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | Full URL of your Railway backend, no trailing slash (e.g. `https://your-app.up.railway.app`) |

> **Note**: `VITE_API_URL` is a build-time variable. Changing it requires a new Vercel deployment.

---

## Deployment Option A: Single Railway Deploy (Recommended)

The Dockerfile builds the React frontend and bundles it with the Express server into a single container. This is the simplest approach.

### Steps

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial deployment"
   git remote add origin <your-github-repo>
   git push -u origin main
   ```

2. **Railway Setup**
   - Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo
   - Railway auto-detects the `Dockerfile` — deployment starts

3. **Add Persistent Volume**
   - In Railway → Your Service → Settings → Volumes
   - Mount path: `/app/data`
   - This persists the SQLite database and uploaded files across deploys

4. **Set Environment Variables** in Railway → Variables:
   ```
   NODE_ENV=production
   JWT_SECRET=<generated-with-openssl-rand-hex-32>
   ADMIN_DEFAULT_PASSWORD=<your-secure-password>
   DB_PATH=/app/data/db.sqlite
   UPLOADS_DIR=/app/data/uploads
   ALLOWED_ORIGIN=https://your-app.up.railway.app
   ```

5. **Configure    - In    - Webhook URL: `https://<your-railway-app>.up.railway.app/api/payment/webhook`
   - Secret: Copy the `   - Events to listen: `payment.captured`, `order.paid`, `qr_code.credited`
   - Alternative webhook path: `/api/payment/
6. **Health Check**
   - Railway auto-checks `/api/health` every 100s (configured in `railway.json`)
   - Should return `{"status":"ok","db":"connected",...}`

---

## Deployment Option B: Split (Vercel Frontend + Railway Backend)

Use this if you want CDN-optimized static hosting for the frontend.

### Backend (Railway)

1. Deploy to Railway using the Dockerfile (same as Option A)
2. Set env vars as above
3. Set `ALLOWED_ORIGIN=https://your-frontend.vercel.app`
4. Railway will give you a URL like `https://your-backend.up.railway.app`

### Frontend (Vercel)

1. Create `vercel.json` (already exists):
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
2. In Vercel → Settings → Environment Variables:
   - `VITE_API_URL=https://your-backend.up.railway.app`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Deploy

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy env file and set a local JWT_SECRET (+ optional dev admin password)
cp .env.example .env

# 3. Run both frontend and backend
npm run dev:full
```

This starts:
- Vite dev server at `http://localhost:5173` (API proxy → `:4000`)
- Express API at `http://localhost:4000`

## Production Build & Test Locally

```bash
# Build frontend
npm run build

# Set production env vars
export NODE_ENV=production
export JWT_SECRET=$(openssl rand -hex 32)
export ADMIN_DEFAULT_PASSWORD=test123
export DB_PATH=./server/test-prod.sqlite
export UPLOADS_DIR=./server/test-uploads
export ALLOWED_ORIGIN=http://localhost:4000

# Start server
node server/index.js
# Visit http://localhost:4000
```

## Database

- SQLite database is auto-created on first run with all tables and indexes
- Default admin user seeded from `ADMIN_EMAIL` / `ADMIN_DEFAULT_PASSWORD`
- 2 sample locations seeded if table is empty
- 4 sample events seeded if table is empty
- Schema uses `CREATE TABLE IF NOT EXISTS` — no separate migration step
- Admin can download DB backup from dashboard (if `ALLOW_DB_BACKUP=true`)

## Security Notes

- `JWT_SECRET` and `ADMIN_DEFAULT_PASSWORD` **must be rotated** if they were ever committed to git history
- `.env` is in `.gitignore` — never commit secrets
- `*.db` and `*.sqlite` are in `.gitignore` — never commit database files
- In production, the server validates all required env vars on startup and fails fast with clear error messages
- Helmet sets security headers; rate limiting is active in production

## Post-Deploy Checklist

- [ ] Set `ADMIN_EMAIL` explicitly in Railway (otherwise the admin account is seeded as the code default `admin@ngo.org`)
- [ ] Change admin password from default
- [ ] Configure real - [ ] Register - [ ] Configure SMTP email (if sending receipt emails)
- [ ] Replace placeholder phone numbers and addresses with real ones
- [ ] Replace placeholder Unsplash images with real ashram photos
- [ ] Update `src/config/bankDetails.js` with real bank/UPI details
- [ ] Add real Google Analytics / Tag Manager if needed
