# FitTrack AI — Production Deployment Guide

## Architecture Overview

- **Frontend**: React + Vite static SPA (`frontend/dist`)
- **Backend**: Strapi v5 Node.js API (`backend/`)
- **Database**: PostgreSQL 16 (Neon, Supabase, AWS RDS, or Railway)
- **Media Storage**: Cloudinary (`@strapi/provider-upload-cloudinary`)
- **AI Engine**: Google Gemini API (`@google/genai`, server-side only)

---

## Option A: Docker Compose (Single-Host / VM Deployment)

1. Copy `.env.example` to `.env` in the repository root and fill in strong secrets + `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Update `VITE_API_URL` in `.env` to match your public backend domain (e.g. `https://api.fittrack.example.com` or `http://localhost:1337` for local Docker testing).
3. Build and start all services:
   ```bash
   docker compose up -d --build
   ```
4. Verify:
   - Frontend: `http://localhost:8080`
   - Strapi API & Admin: `http://localhost:1337/admin`

---

## Option B: Managed Cloud Deployment (Vercel + Render/Railway + Neon)

### 1. Provision PostgreSQL (Neon or Supabase)
Create a PostgreSQL database and copy the connection string (`DATABASE_URL`).

### 2. Deploy Strapi Backend (Render or Railway)
1. Set root directory to `backend`.
2. Build Command: `npm ci && npm run build`
3. Start Command: `npm run start`
4. Configure Environment Variables:
   - `NODE_ENV=production`
   - `DATABASE_CLIENT=postgres`
   - `DATABASE_URL=<your-postgres-connection-string>`
   - `DATABASE_SSL=true`
   - `DATABASE_SSL_REJECT_UNAUTHORIZED=false` (if required by managed provider)
   - `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` (generate unique random base64 strings)
   - `CORS_ORIGINS=https://your-frontend-domain.vercel.app`
   - `GEMINI_API_KEY=<your-google-ai-studio-key>`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `CLOUDINARY_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET` (recommended for persistent image uploads on ephemeral containers)

### 3. Deploy React Frontend (Vercel or Netlify)
1. Set root directory to `frontend`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Environment Variable:
   - `VITE_API_URL=https://your-strapi-backend.onrender.com`
5. Add a SPA rewrite rule (Vercel `vercel.json` or Netlify `_redirects` `/* /index.html 200`) so React Router routes like `/dashboard` and `/scanner` resolve cleanly on page reload.
