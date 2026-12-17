export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type FitnessGoalType = 'lose_weight' | 'maintain_weight' | 'gain_muscle';
export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'athlete';
export type IntensityLevel = 'low' | 'moderate' | 'high';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  athlete: 1.9,
};

const ACTIVITY_METS: Record<string, number> = {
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

export interface NutritionTargetInput {
  age: number;
  gender?: Gender;
  heightCm: number;
  weightKg: number;
  fitnessGoal: FitnessGoalType;
  activityLevel: ActivityLevel;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
}

/**
 * Computes BMR (Mifflin-St Jeor), TDEE, daily calorie target, and balanced macro targets.
 */
export function calculateNutritionTargets(input: NutritionTargetInput): NutritionTargets {
  const genderOffset =
    input.gender === 'male' ? 5 : input.gender === 'female' ? -161 : -78;

  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + genderOffset;
  const multiplier = ACTIVITY_MULTIPLIERS[input.activityLevel] ?? 1.55;
  const tdee = bmr * multiplier;

  let dailyCalorieTarget = Math.round(tdee);
  let macroSplit = { protein: 0.25, carbs: 0.45, fat: 0.3 };

  if (input.fitnessGoal === 'lose_weight') {
    dailyCalorieTarget = Math.max(1200, Math.round(tdee - 450));
    macroSplit = { protein: 0.32, carbs: 0.38, fat: 0.3 };
  } else if (input.fitnessGoal === 'gain_muscle') {
    dailyCalorieTarget = Math.min(6000, Math.round(tdee + 300));
    macroSplit = { protein: 0.3, carbs: 0.48, fat: 0.22 };
  }

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCalorieTarget,
    proteinTargetG: Math.round((dailyCalorieTarget * macroSplit.protein) / 4),
    carbsTargetG: Math.round((dailyCalorieTarget * macroSplit.carbs) / 4),
    fatTargetG: Math.round((dailyCalorieTarget * macroSplit.fat) / 9),
  };
}

/**
 * Estimates approximate calories burned using standard MET values and user weight.
 */
export function estimateActivityCalories(params: {
  activityType: string;
  durationMinutes: number;
  intensity: IntensityLevel;
  weightKg?: number;
}): number {
  const baseMet = ACTIVITY_METS[params.activityType] ?? 4.5;
  const factor = INTENSITY_FACTOR[params.intensity] ?? 1.0;
  const weight = params.weightKg && params.weightKg > 0 ? params.weightKg : 70;
  const hours = params.durationMinutes / 60;
  return Math.max(1, Math.round(baseMet * factor * weight * hours));
}
