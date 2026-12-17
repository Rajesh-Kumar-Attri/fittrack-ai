export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type FitnessGoalType = 'lose_weight' | 'maintain_weight' | 'gain_muscle';
export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'athlete';
export type MealCategory = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';
export type IntensityLevel = 'low' | 'moderate' | 'high';
export type ActivityType =
  | 'Walking'
  | 'Running'
  | 'Cycling'
  | 'Gym Workout'
  | 'Weight Training'
  | 'Swimming'
  | 'Yoga'
  | 'Sports'
  | 'HIIT'
  | 'Other';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  confirmed?: boolean;
  blocked?: boolean;
}

export interface UserProfile {
  documentId: string;
  fullName: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoalType;
  activityLevel: ActivityLevel;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  onboardingCompleted: boolean;
}

export interface FitnessGoal {
  documentId: string;
  goalType: FitnessGoalType;
  startWeightKg: number;
  targetWeightKg: number;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  weeklyWorkoutTarget: number;
  targetDate?: string | null;
  isActive: boolean;
}

export interface DetectedFoodItem {
  name: string;
  estimatedPortion: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface FoodLog {
  documentId: string;
  foodName: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  mealCategory: MealCategory;
  loggedAt: string;
  source: 'manual' | 'ai_scanner';
  aiConfidence?: string | null;
  aiNotes?: string | null;
  imageUrl?: string | null;
  detectedItems?: DetectedFoodItem[] | null;
}

export interface ActivityLog {
  documentId: string;
  activityType: ActivityType;
  durationMinutes: number;
  intensity: IntensityLevel;
  caloriesBurned: number;
  isEstimated: boolean;
  notes?: string | null;
  loggedAt: string;
}

export interface WeightEntry {
  documentId: string;
  weightKg: number;
  recordedAt: string;
  note?: string | null;
}

export interface AiFoodAnalysis {
  isFoodImage: boolean;
  summaryName: string;
  estimatedServingSize: string;
  totalCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  sugarGrams: number;
  sodiumMg: number;
  confidenceLevel: 'high' | 'medium' | 'low';
  confidenceScore: number;
  detectedItems: DetectedFoodItem[];
  uncertaintyNotes: string;
  disclaimer: string;
  provider: string;
  model: string;
  imageUrl?: string | null;
  requiresConfirmation: boolean;
}

export interface DashboardSummary {
  date: string;
  profile: UserProfile | null;
  activeGoal: FitnessGoal | null;
  targets: {
    dailyCalorieTarget: number;
    proteinTargetG: number;
    carbsTargetG: number;
    fatTargetG: number;
  };
  today: {
    caloriesConsumed: number;
    caloriesBurned: number;
    netCalories: number;
    remainingCalories: number;
    proteinConsumed: number;
    carbsConsumed: number;
    fatConsumed: number;
    fiberConsumed: number;
    activeMinutes: number;
    mealCount: number;
    workoutCount: number;
  };
  weeklyCalories: Array<{
    date: string;
    consumed: number;
    burned: number;
    target: number;
  }>;
  recentFoods: FoodLog[];
  recentActivities: ActivityLog[];
}

export interface AnalyticsTrends {
  range: '7d' | '30d';
  dailySeries: Array<{
    date: string;
    consumed: number;
    burned: number;
    net: number;
    target: number;
    protein: number;
    carbs: number;
    fat: number;
    workouts: number;
    workoutMinutes: number;
  }>;
  macroBreakdown: Array<{ name: string; grams: number; calories: number }>;
  mealCategoryBreakdown: Array<{ category: string; calories: number }>;
  activityBreakdown: Array<{
    activityType: string;
    sessions: number;
    minutes: number;
    calories: number;
  }>;
  weightProgression: Array<{
    documentId: string;
    date: string;
    recordedAt: string;
    weightKg: number;
    note?: string | null;
  }>;
  goalStats: {
    dailyCalorieTarget: number;
    avgCaloriesConsumed: number;
    totalCaloriesBurned: number;
    loggedDaysCount: number;
    calorieAdherencePct: number;
    weeklyWorkoutsCompleted: number;
    weeklyWorkoutTarget: number;
    workoutGoalPct: number;
    currentWeightKg: number | null;
    targetWeightKg: number | null;
  };
}
