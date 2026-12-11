# Railway Deployment Instructions — Vriddhanand Ashram Backend

Follow these step-by-step instructions to deploy the Express + SQLite backend to **Railway** with persistent volume storage.

---

## 🚀 Step 1: Create a Railway Project

1. Log into your account at [Railway.app](https://railway.app/).
2. Click **+ New Project** in your dashboard.
3. Select **Deploy from GitHub repo**.
4. Search for and select the `Vriddhanand-Ashram-SL` repository.

---

## 💾 Step 2: Attach a Persistent Volume

1. Once the service is created in Railway, click on the service card.
2. Go to the **Volumes** tab (or right-click canvas and select **Volume**).
3. Click **Add Volume** and attach it to your backend service.
4. Set the **Mount Path** to:
   ```
   /app/data
   ```
   *(This ensures both `db.sqlite` and uploaded photos/videos in `uploads/` survive redeployments and service restarts).*

---

## 🔑 Step 3: Configure Environment Variables

Navigate to the **Variables** tab of your service and add the following environment variables:

| Variable Name | Value / Instruction |
| :--- | :--- |
| `PORT` | *(Railway injects this automatically — do NOT override)* |
| `JWT_SECRET` | Generate a 32-byte hex secret (`openssl rand -hex 32`) |

| `DB_PATH` | `/app/data/db.sqlite` |
| `UPLOADS_DIR` | `/app/data/uploads` |
| `ALLOWED_ORIGIN` | `https://your-app.vercel.app` *(update after Phase 3 Vercel deployment)* |
| `| `| `SMTP_HOST` | *(Leave empty for now — future pass)* |
| `SMTP_USER` | *(Leave empty for now — future pass)* |
| `SMTP_PASS` | *(Leave empty for now — future pass)* |

---

## 🌐 Step 4: Deploy & Get Public Backend URL

1. Railway will automatically build the Dockerfile and launch your API service.
2. Go to **Settings** -> **Networking** -> **Generate Domain** (or custom domain).
3. Copy the public backend URL (e.g., `https://vriddhanand-backend.up.railway.app`).
4. Test the health check endpoint in your browser:
   ```
   https://vriddhanand-backend.up.railway.app/api/health
   ```
   Expected response: `{"status":"ok","time":"..."}`
