# FitTrack AI — REST API Documentation

Base URL (Local): `http://localhost:1337/api`

All protected endpoints require an `Authorization: Bearer <jwt>` header obtained from `/api/auth/local` or `/api/auth/local/register`.

---

## 1. Authentication

### `POST /api/auth/local/register`
Creates a new user account and returns a JWT + user object.
- **Body**: `{ "username": "alex_fit", "email": "alex@example.com", "password": "Password123!" }`
- **Response (`200`)**: `{ "jwt": "...", "refreshToken": "...", "user": { "id": 1, "username": "alex_fit", "email": "alex@example.com" } }`

### `POST /api/auth/local`
Authenticates an existing user and sets an `httpOnly` refresh cookie (`strapi_up_refresh`).
- **Body**: `{ "identifier": "alex@example.com", "password": "Password123!" }`
- **Response (`200`)**: `{ "jwt": "...", "user": { ... } }`

### `POST /api/auth/refresh`
Exchanges a valid refresh cookie or `{ "refreshToken": "..." }` for a fresh access JWT.

### `POST /api/auth/logout`
Revokes the active refresh session.

---

## 2. User Profile & Onboarding

### `GET /api/user-profiles/me`
Returns the authenticated user's profile (`null` if onboarding has not been completed).

### `PUT /api/user-profiles/me`
Creates or updates the authenticated user's profile, calculates Mifflin-St Jeor nutrition targets (when `recalculateTargets: true`), syncs the active `fitness-goal`, and logs a `weight-history` record when weight changes.
- **Body**:
```json
{
  "fullName": "Alex Rivera",
  "age": 24,
  "gender": "male",
  "heightCm": 178,
  "weightKg": 76,
  "targetWeightKg": 72,
  "fitnessGoal": "lose_weight",
  "activityLevel": "moderately_active",
  "weeklyWorkoutTarget": 4,
  "recalculateTargets": true
}
```

---

## 3. Food Logs

All routes are strictly scoped to the authenticated user.

- `GET /api/food-logs?filters[loggedAt][$gte]=...&filters[loggedAt][$lte]=...&sort=loggedAt:desc`
- `GET /api/food-logs/:documentId`
- `POST /api/food-logs`
```json
{
  "data": {
    "foodName": "Grilled Chicken Rice Bowl",
    "servingSize": "1 bowl (380g)",
    "calories": 540,
    "protein": 44,
    "carbs": 58,
    "fat": 14,
    "fiber": 6,
    "mealCategory": "Lunch",
    "loggedAt": "2026-12-18T12:30:00.000Z",
    "source": "manual"
  }
}
```
- `PUT /api/food-logs/:documentId`
- `DELETE /api/food-logs/:documentId`

---

## 4. AI Food Scanner (Google Gemini Vision)

### `GET /api/nutrition-ai/status`
Returns server AI readiness without exposing secrets:
```json
{
  "data": {
    "provider": "gemini",
    "model": "gemini-3.5-flash-lite",
    "configured": true,
    "maxFileSizeBytes": 5242880,
    "allowedMimeTypes": ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic", "image/heif"]
  }
}
```

### `POST /api/nutrition-ai/analyze-food`
Analyzes an uploaded food image server-side using Google Gemini structured JSON output. **Does not save a `food-log` automatically.**
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `image` (required file, JPEG/PNG/WEBP/HEIC, max 5 MB)
  - `mealHint` (optional string context)
- **Response (`200`)**:
```json
{
  "data": {
    "isFoodImage": true,
    "summaryName": "Grilled Chicken Salad with Avocado",
    "estimatedServingSize": "1 large bowl (~380g)",
    "totalCalories": 520,
    "proteinGrams": 41,
    "carbsGrams": 24,
    "fatGrams": 28,
    "fiberGrams": 8,
    "sugarGrams": 5,
    "sodiumMg": 640,
    "confidenceLevel": "high",
    "confidenceScore": 0.86,
    "detectedItems": [
      { "name": "Grilled chicken breast", "estimatedPortion": "150g", "calories": 248, "proteinGrams": 46, "carbsGrams": 0, "fatGrams": 5.4 }
    ],
    "uncertaintyNotes": "Dressing quantity and cooking oil are estimated visually.",
    "disclaimer": "AI-generated nutritional values are approximate visual estimates and not medical or clinical dietary advice. Please review and adjust before saving.",
    "provider": "gemini",
    "model": "gemini-3.5-flash-lite",
    "imageUrl": "/uploads/food_scan_123.jpg",
    "requiresConfirmation": true
  }
}
```
- **Error Responses**:
  - `400`: `MISSING_IMAGE`, `INVALID_FILE_TYPE`, `FILE_TOO_LARGE`
  - `429`: `AI_RATE_LIMITED`
  - `503`: `AI_NOT_CONFIGURED` (when `GEMINI_API_KEY` is not set)

---

## 5. Activity Logs

- `GET /api/activity-logs`
- `POST /api/activity-logs` (omitting `caloriesBurned` triggers server-side MET estimation using user weight)
- `PUT /api/activity-logs/:documentId`
- `DELETE /api/activity-logs/:documentId`

---

## 6. Weight History & Fitness Goals

- `GET /api/weight-histories`
- `POST /api/weight-histories` (also updates `user-profile.weightKg`)
- `DELETE /api/weight-histories/:documentId`
- `GET /api/fitness-goals`

---

## 7. Analytics

### `GET /api/analytics/summary?date=YYYY-MM-DD`
Returns daily targets, consumed/burned/remaining calories, macros, 7-day intake vs burned array, and 5 most recent food & activity logs.

### `GET /api/analytics/trends?range=7d|30d`
Returns `dailySeries`, `macroBreakdown`, `mealCategoryBreakdown`, `activityBreakdown`, `weightProgression`, and `goalStats`.
