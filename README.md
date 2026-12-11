# ⚠️ CRITICAL SETUP GUIDE FOR ALL DEVELOPERS & TEAM MEMBERS ⚠️

---

> # 🚨 DO NOT COPY OR SHARE `node_modules` ACROSS COMPUTERS! 🚨
>
> ### 🛑 WHY: Native C++ Binary Compatibility
> **NEVER copy, zip, or paste the `node_modules/` folder between different computers (Windows / macOS / Linux).**  
> This project uses high-performance native engines (`better-sqlite3`, `sharp`) compiled specifically for the host CPU/OS architecture. Copying `node_modules` across devices will cause immediate binary crashes (`DLL / ELF / architecture mismatch`).
>
> ---
>
> ## 🚀 RUN THE PROJECT USING THESE 3 COMMANDS ONLY:
>
> ```bash
> # 1. Clone the repository
> git clone https://github.com/Amit-Sharia/Vriddhanand-Ashram-SL.git
> cd Vriddhanand-Ashram-SL
>
> # 2. Install exact locked dependencies (clean install & native compilation)
> npm ci
>
> # 3. Start the entire Full-Stack Application (Backend API + Frontend Web)
> npm run dev:full
> ```
>
> ### 🌐 Application Access Endpoints:
> * **Frontend Web Application (Vite)**: [http://localhost:5173](http://localhost:5173)
> * **Backend Express API**: [http://localhost:4000/api](http://localhost:4000/api)
> * **1-Click Razorpay Test Payment**: [http://localhost:5173/test-razorpay](http://localhost:5173/test-razorpay)
> * **80G & Legal Compliance Disclosures**: [http://localhost:5173/compliance](http://localhost:5173/compliance)
> * **Refund & Dispute Policy**: [http://localhost:5173/refund-policy](http://localhost:5173/refund-policy)
>
> ---
>
> ### 🐳 Alternative: 100% Docker Containerized (Zero Node Setup Needed)
> ```bash
> docker compose up --build
> ```

---

# Vriddhanand Ashram — Elder Care NGO Platform

A full-stack production web application for **Vriddhanand Ashram**, an elder-care NGO supporting senior citizens with shelter, medical care, and community. Built with a modern React (Vite) frontend and an Express + SQLite backend, featuring direct Bank Transfer, dynamic local UPI QR codes, instant 80G tax-exempt donation receipts, an elder admission system, volunteer management, and an administrative dashboard.

Fully containerized to run seamlessly across **any OS (Windows, macOS, Linux)** using Docker & Docker Compose.

---

## Quick Start with Docker (Recommended for Any OS)

Containerization allows running the entire application (Frontend, Backend API, SQLite database, and Redis background queues) on **Windows**, **macOS**, or **Linux** without needing to manually install Node.js, C++ build tools, Python, or FFmpeg on your host.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows / macOS / Linux) or Docker Engine with Docker Compose (or Podman).

### 1. Run Everything in One Command (Production Mode)

Clone the repository and run:

```bash
docker compose up --build
```

To run in the background (detached mode):

```bash
docker compose up -d --build
```

### 2. Access the Application

- **Web Application & Frontend SPA**: [http://localhost:4000](http://localhost:4000)
- **Backend API Root**: [http://localhost:4000/api](http://localhost:4000/api)
- **Health Check**: [http://localhost:4000/api/health](http://localhost:4000/api/health)
- **Admin Dashboard**: [http://localhost:4000/admin](http://localhost:4000/admin)
  - Default Email: `admin@ashram.local` (or `admin@ngo.org`)
  - Default Password: `Admin123!` (or value configured in `.env`)

### 3. Docker Management Commands

| Task | Command | npm Shortcut |
|------|---------|--------------|
| Build image | `docker compose build` | `npm run docker:build` |
| Start stack in background | `docker compose up -d` | `npm run docker:up` |
| Stop stack | `docker compose down` | `npm run docker:down` |
| View live logs | `docker compose logs -f` | `npm run docker:logs` |
| Restart containers | `docker compose restart` | — |
| Download all dependencies (exact versions) | `docker compose run --rm app npm ci` | `npm run docker:install` |
| Download dependencies via pure Docker | `docker run --rm -v "$(pwd):/app" -w /app node:22-slim npm ci` | `npm run docker:deps` |

### 4. Containerized Live Development (Hot Reloading)

If you want live hot-reloading for both the React frontend and Express backend inside containers:

```bash
docker compose -f docker-compose.dev.yml up --build
# or using npm:
npm run docker:dev
```
- Frontend Dev Server: [http://localhost:5173](http://localhost:5173)
- Backend API Server: [http://localhost:4000](http://localhost:4000)

### 5. Download All Dependencies Using Docker (Exact Versions)

To download and install all project dependencies locally with the exact versions locked in `package-lock.json` using Docker (without needing Node.js or npm installed on your machine):

#### Using Docker Compose (Recommended)
```bash
docker compose run --rm app npm ci
# Or using the npm shortcut:
npm run docker:install
```

#### Using Standalone Docker
- **Linux & macOS**:
  ```bash
  docker run --rm -v "$(pwd):/app" -w /app node:22-slim npm ci
  ```
- **Windows (PowerShell)**:
  ```powershell
  docker run --rm -v "${PWD}:/app" -w /app node:22-slim npm ci
  ```
- **Windows (Command Prompt / CMD)**:
  ```cmd
  docker run --rm -v "%cd%:/app" -w /app node:22-slim npm ci
  ```

> `npm ci` reads `package-lock.json` directly to guarantee byte-for-byte exact reproducible dependency versions across all operating systems.

---

## Running Locally Without Docker (Native Node.js)

### Prerequisites
- Node.js >= 18.0.0 (Node 20 or Node 22 recommended)
- npm >= 9.0.0

### 1. Install Dependencies

```bash
npm install
# Or for clean install matching package-lock.json:
npm ci
```

### 2. Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

### 3. Seed the Database (Optional Initial Data)

```bash
npm run seed
```

### 4. Run Commands

#### Run Everything Concurrently (Full Stack)
Runs both the backend Express server on port 4000 and the Vite frontend on port 5173:
```bash
npm run dev:full
```

#### Run Frontend Only
Starts the Vite development server with hot module replacement:
```bash
npm run dev
```
Accessible at [http://localhost:5173](http://localhost:5173) (proxies `/api` and `/uploads` to port 4000).

#### Run Backend Only
Starts the Express API server:
```bash
npm run server
```
Accessible at [http://localhost:4000](http://localhost:4000).

#### Run Backend Integration Tests
Executes the automated 29-test integration test suite against the running server:
```bash
npm run test:backend
```

#### Production Build & Run Locally
```bash
npm run build     # Builds React production bundle into /dist
npm run server    # Serves both the compiled frontend and API on port 4000
```

---

## Operating System Notes

- **Windows (10/11)**:
  - Install Docker Desktop with WSL2 backend enabled.
  - Run commands in PowerShell, Command Prompt, or WSL2 terminal.
  - Persistent SQLite data and uploads are stored in the `./data` directory mapped automatically.
- **macOS (Intel & Apple Silicon M1/M2/M3/M4)**:
  - Docker Desktop handles cross-architecture builds automatically.
  - Ports `4000` and `6379` map directly to localhost.
- **Linux (Ubuntu / Debian / Fedora / Arch)**:
  - Works with standard Docker Engine or Podman.
  - If using Podman, `podman compose up --build` works out of the box.

---

## Environment Variables

See `.env.example` for the complete template. Key variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: `4000`) |
| `NODE_ENV` | No | Environment (`development` or `production`) |
| `JWT_SECRET` | **Yes** | Secret key for JWT token signing. Use a strong random string in production. |
| `ADMIN_EMAIL` | No | Admin login email (default: `admin@ashram.local`) |
| `ADMIN_DEFAULT_PASSWORD` | No | Initial admin password (default: `Admin123!`). **Change in production!** |
| `STORAGE_PROVIDER` | No | Storage backend: `local` (default), `s3`, or `cloudinary` |
| `DB_PATH` | No | Custom SQLite database file path (in container: `/app/data/db.sqlite`) |
| `UPLOADS_DIR` | No | Custom uploads directory path (in container: `/app/data/uploads`) |
| `REDIS_HOST` | No | Redis host for BullMQ video processing (default: `redis` in Docker, `127.0.0.1` locally) |
| `REDIS_PORT` | No | Redis port (default: `6379`) |
| `ALLOWED_ORIGIN` | No | Comma-separated allowed CORS origins |
| `SMTP_HOST` | No | SMTP server host (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | No | SMTP port (e.g. `587`) |
| `SMTP_USER` | No | SMTP username for sending receipt emails |
| `SMTP_PASS` | No | SMTP password for sending receipt emails |

---

## Project Structure

```
├── server/
│   ├── index.js              # Express server entry point (serves API + SPA)
│   ├── db.js                 # SQLite schema, migrations, auto-seed
│   ├── routes/
│   │   ├── auth.js           # Login, register, password reset, audit logs
│   │   ├── donations.js      # Create/confirm/verify donations
│   │   ├── gallery.js        # Albums, media upload, approval workflow
│   │   ├── volunteer.js      # Volunteer applications
│   │   ├── contact.js        # Contact form messages
│   │   ├── registrations.js  # Elder registration forms
│   │   ├── locations.js      # Ashram locations + facilities
│   │   ├── events.js         # Events calendar + RSVPs
│   │   └── newsletter.js     # Newsletter subscriptions
│   ├── middleware/
│   │   ├── auth.js           # JWT auth middleware (requireAuth, requireAdmin)
│   │   └── upload.js         # Multer config + Sharp image processing
│   ├── validators/
│   │   └── schemas.js        # All Zod validation schemas
│   ├── services/
│   │   ├── emailService.js   # Nodemailer + PDFKit 80G receipt emails
│   │   └── storageService.js # Cloud & Local storage abstraction (S3, Cloudinary, Local)
│   ├── queues/
│   │   └── videoQueue.js     # BullMQ video transcoding (optional, uses Redis)
│   └── utils/
│       ├── logger.js         # Pino logger
│       └── sanitize.js       # XSS prevention utility
├── src/
│   ├── main.jsx              # React entry point
│   ├── App.jsx               # Routes, providers, layout
│   ├── api/client.js         # Central API client with all endpoints
│   ├── context/
│   │   ├── AuthContext.jsx   # Auth state management
│   │   └── LanguageContext.jsx# i18n (English/Hindi/Marathi)
│   ├── pages/                # All frontend page components
│   ├── components/           # Reusable UI components
│   └── data/                 # Mock data & translations
├── scripts/
│   └── test-backend.mjs      # Automated backend test suite
├── Dockerfile                # Multi-stage production container definition
├── docker-compose.yml        # Production Docker compose orchestration
├── docker-compose.dev.yml    # Development Docker compose with hot-reloading
└── package.json              # Scripts & dependencies
```

---

## Features

### Public Pages
- **Home** — Hero section, live stats, services grid, testimonials
- **About** — Ashram history, mission, timeline
- **Services** — Healthcare, physiotherapy, meals, counselling, emergency care
- **Gallery** — Photo/video albums with lightbox viewer and HLS streaming
- **Locations** — Ashram branch locations with facility listings
- **Events** — Interactive calendar with RSVP functionality
- **Donate** — 3-step donation flow with dynamic UPI QR code generator & 80G receipt download
- **Volunteer** — Volunteer registration and scheduling form
- **Register** — Elder admission application form
- **Contact** — Contact form with Google Maps integration and direct messaging

### Donation Flow
1. User enters amount + optional message
2. System creates donation record in DB (status: `pending`)
3. Dynamic single-use UPI QR code is rendered in the browser
4. Real-time verification detects payment completion
5. Payment verified → status set to `verified` → 80G tax receipt PDF emailed
6. User can download PDF receipt from the success page

### Admin Dashboard (`/admin`)
- Donation management & payment verification
- 80G tax receipt generation and status tracking
- Elder admission review and approval
- Volunteer application management
- Photo & video album uploads with background transcoding
- Contact messages & inquiries inbox
- Audit logs and database backup download

### User Dashboard (`/dashboard`)
- Personal donation history
- Profile information
- Media upload request submission

---

## Cloud Deployment

### Docker Deployment
```bash
docker build -t vriddhanand-ashram .
docker run -p 4000:4000 --env-file .env vriddhanand-ashram
```

### Frontend (Vercel)
1. Connect your GitHub repository to Vercel
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add `VITE_API_URL` environment variable pointing to your backend URL

### Backend (Railway)
1. Connect repository to Railway
2. Set `NODE_ENV=production`
3. Configure required environment variables (see table above)
4. Railway will automatically build and run the multi-stage Dockerfile

---

## What's Placeholder (To Be Replaced by Owner)

- **Photos**: Gallery uses Unsplash stock images; replace with real ashram photos
- **Bank details**: `src/config/bankDetails.js` has placeholder UPI/account info
- **Testimonials**: `src/data/mockData.js` has sample testimonials
- **Founders**: `src/data/mockData.js` has placeholder founder data
- **Location addresses**: Seeded location data uses placeholder addresses
- **SMTP credentials**: Configure for email receipt delivery
- **Admin password**: Change `ADMIN_DEFAULT_PASSWORD` from the default

---

---

## 🔒 Security Notice & Secret Rotation

> **CRITICAL PRE-DEPLOYMENT REQUIREMENT:**
> If any API keys, database credentials, JWT secrets, SMTP passwords, or Razorpay secrets were ever committed or stored in git history during development, **rotate them immediately** in your service provider dashboards (Razorpay, Google Cloud, Email/SMTP provider) before launching in production.
> 
> - Ensure `.env` is never committed to public or private source repositories (enforced in `.gitignore`).
> - Use strong cryptographically generated secrets (`JWT_SECRET`, `ENCRYPTION_KEY`, `ADMIN_DEFAULT_PASSWORD`).
> - Restrict `ALLOWED_ORIGIN` to your authorized production domain.

## License

Proprietary — Vriddhanand Ashram Trust. All rights reserved.
