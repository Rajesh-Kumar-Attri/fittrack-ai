# FitTrack AI — Full-Stack AI Fitness & Nutrition Platform

FitTrack AI is a production-structured full-stack SaaS application built with **React, Vite, Tailwind CSS, Strapi v5, PostgreSQL, and Google Gemini Vision**. It combines biometric calorie budgeting, manual and AI-assisted meal tracking, MET-calibrated workout logging, and live database-driven analytics.

---

## Key Features

- **Secure Authentication & Onboarding**: Strapi Users-Permissions JWT authentication with refresh sessions, protected routes, and a personalized biometric onboarding flow using the **Mifflin-St Jeor** equation.
- **Google Gemini AI Food Scanner**: Upload or capture a meal photo to analyze ingredients, portion sizes, calories, macros, fiber, sugar, sodium, confidence scores, and uncertainty caveats via structured Gemini JSON output (`@google/genai`). Users always review and edit estimates before saving.
- **Food & Macro Tracker**: Full CRUD meal logging categorized by Breakfast, Lunch, Dinner, and Snacks with daily date filtering.
- **Activity & Workout Tracking**: Log Walking, Running, Cycling, Weight Training, Swimming, Yoga, HIIT, and Sports with weight-calibrated approximate MET calorie expenditure estimates.
- **Real-Time Dashboard & Analytics**: Interactive Recharts visualizations (7-day & 30-day calorie intake vs. burn trends, macro pie breakdown, workout minutes, goal adherence, and weight progression).
- **Owner-Isolated Backend Security**: Every Strapi controller derives ownership exclusively from the verified JWT (`ctx.state.user.id`), blocking cross-user reads, spoofing filters, updates, and deletes.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide React |
| **Backend** | Strapi v5 (TypeScript), Zod validation, Modular AI Service |
| **Database** | PostgreSQL (Production / Docker) & SQLite (`better-sqlite3` for zero-config local dev) |
| **AI** | Google Gemini API (`@google/genai`, structured JSON schema, server-side only) |
| **Media Storage** | Cloudinary provider (`@strapi/provider-upload-cloudinary`) or local Strapi uploads |

---

## Project Structure

```text
fittrack-ai/
├── docker-compose.yml              # PostgreSQL 16 + Strapi + Nginx Frontend
├── .env.example
├── docs/
│   ├── API.md                      # Complete REST API reference
│   ├── DATABASE_SCHEMA.md          # ER diagram & Strapi content-type specs
│   └── DEPLOYMENT.md               # Docker & Cloud deployment guide
├── backend/                        # Strapi v5 TypeScript backend
│   ├── config/                     # database.ts, middlewares.ts, plugins.ts
│   └── src/
│       ├── index.ts                # Auto-configures role permissions on bootstrap
│       ├── utils/                  # nutrition.ts (Mifflin-St Jeor & MET), ownership.ts
│       ├── services/ai/            # Modular AI interface + GeminiNutritionProvider
│       └── api/                    # user-profile, fitness-goal, food-log, activity-log,
│                                   # weight-history, nutrition-ai, analytics
└── frontend/                       # React + Vite + Tailwind CSS
    └── src/
        ├── api/                    # Axios client with JWT refresh interceptor
        ├── components/             # UI design system, AppShell, Meal & Activity modals
        ├── context/                # AuthContext, ToastContext
        ├── pages/                  # Landing, Auth, Onboarding, Dashboard, Food, Scanner,
        │                           # Activities, Analytics, Profile
        └── utils/                  # Live preview nutrition & MET calculators
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `v22.x` or `v24.x` (Active LTS)
- npm `v10+`
- Optional: PostgreSQL 16 (or use SQLite default for instant local startup)
- Optional: Google Gemini API Key from [Google AI Studio](https://aistudio.google.com/)

### 1. Configure & Start Backend (Strapi)
```bash
cd backend
cp .env.example .env
# Edit backend/.env and add your GEMINI_API_KEY (and PostgreSQL credentials if using Postgres)
npm install
npm run build
npm run develop
```
Strapi starts on `http://localhost:1337`. On first startup, `src/index.ts` automatically configures all `authenticated` and `public` role permissions for FitTrack AI endpoints.

### 2. Configure & Start Frontend (React + Vite)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Documentation

- [REST API Reference](docs/API.md)
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)

---

## Medical & AI Disclaimer

AI-generated nutritional estimates and MET-based calorie burn calculations are approximate wellness indicators and are not medical or clinical dietary advice.
