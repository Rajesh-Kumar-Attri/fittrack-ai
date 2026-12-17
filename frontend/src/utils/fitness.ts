import type { ActivityLevel, ActivityType, FitnessGoalType, Gender, IntensityLevel } from '../types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  athlete: 1.9,
};

const ACTIVITY_METS: Record<ActivityType, number> = {
  Walking: 3.5,
  Running: 9.8,
  Cycling: 7.5,
  'Gym Workout': 5.5,
  'Weight Training': 5.0,
  Swimming: 8.0,
  Yoga: 3.0,
  Sports: 7.0,
  HIIT: 9.0,
  Other: 4.5,
};

const INTENSITY_FACTOR: Record<IntensityLevel, number> = {
  low: 0.8,
  moderate: 1.0,
  high: 1.25,
};

export function calculateNutritionPreview(input: {
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  fitnessGoal: FitnessGoalType;
  activityLevel: ActivityLevel;
}) {
  const genderOffset =
    input.gender === 'male' ? 5 : input.gender === 'female' ? -161 : -78;
  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + genderOffset;
  const tdee = bmr * (ACTIVITY_MULTIPLIERS[input.activityLevel] ?? 1.55);

  let dailyCalorieTarget = Math.round(tdee);
  let split = { protein: 0.25, carbs: 0.45, fat: 0.3 };

  if (input.fitnessGoal === 'lose_weight') {
    dailyCalorieTarget = Math.max(1200, Math.round(tdee - 450));
    split = { protein: 0.32, carbs: 0.38, fat: 0.3 };
  } else if (input.fitnessGoal === 'gain_muscle') {
    dailyCalorieTarget = Math.min(6000, Math.round(tdee + 300));
    split = { protein: 0.3, carbs: 0.48, fat: 0.22 };
  }

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCalorieTarget,
    proteinTargetG: Math.round((dailyCalorieTarget * split.protein) / 4),
    carbsTargetG: Math.round((dailyCalorieTarget * split.carbs) / 4),
    fatTargetG: Math.round((dailyCalorieTarget * split.fat) / 9),
  };
}

export function estimateActivityCalories(params: {
  activityType: ActivityType;
  durationMinutes: number;
  intensity: IntensityLevel;
  weightKg?: number;
}): number {
  const met = ACTIVITY_METS[params.activityType] ?? 4.5;
  const factor = INTENSITY_FACTOR[params.intensity] ?? 1.0;
  const weight = params.weightKg && params.weightKg > 0 ? params.weightKg : 70;
  return Math.max(1, Math.round(met * factor * weight * (params.durationMinutes / 60)));
}

export function toLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalDateTimeInput(isoString?: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export const GOAL_LABELS: Record<FitnessGoalType, string> = {
  lose_weight: 'Lose Weight',
  maintain_weight: 'Maintain Weight',
  gain_muscle: 'Gain Muscle',
};

export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentary (Desk job)',
  lightly_active: 'Lightly Active (1–3 days/wk)',
  moderately_active: 'Moderately Active (3–5 days/wk)',
  very_active: 'Very Active (6–7 days/wk)',
  athlete: 'Athlete (2x daily training)',
};
