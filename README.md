# 📬 Open API — Your Personal Inbox

A deployable API that lets anyone send you files, JSON, or feedback — and you see it all in a private dashboard.

---

## 🚀 Deploy in 3 Steps

### Step 1 — Get a free database (Supabase)

1. Go to [supabase.com](https://supabase.com) → create a free account
2. Click **New Project** → give it a name
3. Once created: go to **Settings → Database → Connection string → URI**
4. Copy the `postgresql://...` connection string — you'll need it in Step 3

### Step 2 — Push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
# Create a repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### Step 3 — Deploy on Render

1. Go to [render.com](https://render.com) → **New → Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
   - **Instance Type:** Free
4. Under **Environment Variables**, add:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Your Supabase connection string |
| `DASHBOARD_PASSWORD` | A password only you know |
| `SESSION_SECRET` | Any long random string |

5. Click **Create Web Service** — done!

---

## 📡 Public Endpoints (anyone can use)

### Upload files
```bash
curl -X POST https://YOUR-APP.onrender.com/files/upload \
  -F "files=@photo.jpg"
```

### Send JSON
```bash
curl -X POST https://YOUR-APP.onrender.com/json \
  -H "Content-Type: application/json" \
  -d '{"hello": "world"}'
```

### Submit feedback
```bash
curl -X POST https://YOUR-APP.onrender.com/feedback \
  -H "Content-Type: application/json" \
  -d '{"message": "This is great!", "rating": 5, "name": "Juan"}'
```

---

## 🔐 Your Private Dashboard

Visit: `https://YOUR-APP.onrender.com/dashboard`

Enter your `DASHBOARD_PASSWORD` to see everything received — files (with download), JSON payloads, and feedback — in a clean inbox UI. You can also delete entries from there.

---

## 📋 All API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health check |
| POST | `/files/upload` | Upload files (field: `files`) |
| GET | `/files` | List all files |
| GET | `/files/:id` | Download file |
| DELETE | `/files/:id` | Delete file |
| POST | `/json` | Receive JSON |
| GET | `/json` | List all JSON |
| DELETE | `/json/:id` | Delete JSON record |
| POST | `/feedback` | Submit feedback |
| GET | `/feedback` | List feedback |
| DELETE | `/feedback/:id` | Delete feedback |
| GET | `/dashboard` | Your private inbox |
