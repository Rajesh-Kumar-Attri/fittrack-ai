import type { AnalyzeFoodImageInput, NutritionAnalysisResult } from './types';

export interface INutritionAIProvider {
  readonly name: string;
  isConfigured(): boolean;
  getModelName(): string;
  analyzeFoodImage(input: AnalyzeFoodImageInput): Promise<NutritionAnalysisResult>;
}
