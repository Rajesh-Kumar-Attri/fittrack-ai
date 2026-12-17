export interface FoodItemEstimate {
  name: string;
  estimatedPortion: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface NutritionAnalysisResult {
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
  confidenceLevel: ConfidenceLevel;
  confidenceScore: number;
  detectedItems: FoodItemEstimate[];
  uncertaintyNotes: string;
  disclaimer: string;
  provider: string;
  model: string;
}

export interface AnalyzeFoodImageInput {
  imageBuffer: Buffer;
  mimeType: string;
  mealHint?: string;
}

export class AIProviderError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(code: string, statusCode: number, message: string) {
    super(message);
    this.name = 'AIProviderError';
    this.code = code;
    this.statusCode = statusCode;
  }
}
