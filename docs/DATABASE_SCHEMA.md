# FitTrack AI — Database Schema & Relationships

FitTrack AI uses Strapi v5 content-types backed by PostgreSQL in production (`DATABASE_CLIENT=postgres`) and SQLite (`better-sqlite3`) for zero-config local development.

## Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| USER_PROFILE : "has one"
    USER ||--o{ FITNESS_GOAL : "owns"
    USER ||--o{ FOOD_LOG : "logs"
    USER ||--o{ ACTIVITY_LOG : "logs"
    USER ||--o{ WEIGHT_HISTORY : "records"

    USER {
        int id PK
        string username
        string email
        string password
        boolean confirmed
    }

    USER_PROFILE {
        string documentId PK
        int user FK
        string fullName
        int age
        enum gender
        decimal heightCm
        decimal weightKg
        decimal targetWeightKg
        enum fitnessGoal
        enum activityLevel
        int dailyCalorieTarget
        int proteinTargetG
        int carbsTargetG
        int fatTargetG
        boolean onboardingCompleted
    }

    FITNESS_GOAL {
        string documentId PK
        int user FK
        enum goalType
        decimal startWeightKg
        decimal targetWeightKg
        int dailyCalorieTarget
        int proteinTargetG
        int carbsTargetG
        int fatTargetG
        int weeklyWorkoutTarget
        date targetDate
        boolean isActive
    }

    FOOD_LOG {
        string documentId PK
        int user FK
        string foodName
        string servingSize
        decimal calories
        decimal protein
        decimal carbs
        decimal fat
        decimal fiber
        enum mealCategory
        datetime loggedAt
        enum source
        string aiConfidence
        text aiNotes
        string imageUrl
        json detectedItems
    }

    ACTIVITY_LOG {
        string documentId PK
        int user FK
        enum activityType
        int durationMinutes
        enum intensity
        decimal caloriesBurned
        boolean isEstimated
        text notes
        datetime loggedAt
    }

    WEIGHT_HISTORY {
        string documentId PK
        int user FK
        decimal weightKg
        datetime recordedAt
        string note
    }
```

## Content Types Summary

| Content Type | UID | Relation to User | Key Responsibilities |
| --- | --- | --- | --- |
| **User Profile** | `api::user-profile.user-profile` | `oneToOne` | Onboarding biometrics, Mifflin-St Jeor targets, profile editing |
| **Fitness Goal** | `api::fitness-goal.fitness-goal` | `manyToOne` | Active and historical calorie/macro/weekly workout targets |
| **Food Log** | `api::food-log.food-log` | `manyToOne` | Manual and AI-scanned meals, macros, and optional image URL |
| **Activity Log** | `api::activity-log.activity-log` | `manyToOne` | Workouts, duration, intensity, and MET-estimated or custom burn |
| **Weight History** | `api::weight-history.weight-history` | `manyToOne` | Timestamped weigh-ins for progress charts |

## Ownership & Security Enforcement

- Every controller uses `createOwnedController` (`backend/src/utils/ownership.ts`) or `getAuthenticatedUserId(ctx)`.
- Client-supplied `user`, `id`, or `documentId` fields in request bodies or filter query objects are stripped server-side.
- `find` always injects `filters.user = { id: ctx.state.user.id }`.
- `findOne`, `update`, and `delete` verify `entry.user.id === ctx.state.user.id` and return `404` if not owned.
