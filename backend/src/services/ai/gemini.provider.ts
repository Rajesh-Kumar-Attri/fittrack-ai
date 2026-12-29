import { GoogleGenAI, Type } from '@google/genai';
import type { INutritionAIProvider } from './provider';
import {
  AIProviderError,
  type AnalyzeFoodImageInput,
  type ConfidenceLevel,
  type NutritionAnalysisResult,
} from './types';

const DISCLAIMER =
  'AI-generated nutritional values are approximate visual estimates and not medical or clinical dietary advice. Please review and adjust before saving.';

const nutritionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    isFoodImage: {
      type: Type.BOOLEAN,
      description: 'True if the image clearly contains food or beverages, false otherwise.',
    },
    summaryName: {
      type: Type.STRING,
      description: 'Concise meal title describing all visible foods, e.g., "Grilled Chicken Salad with Avocado".',
    },
    estimatedServingSize: {
      type: Type.STRING,
      description: 'Estimated total portion size, e.g., "1 large bowl (~380g)".',
    },
    totalCalories: {
      type: Type.NUMBER,
      description: 'Total estimated kilocalories (kcal) for the meal shown.',
    },
    proteinGrams: {
      type: Type.NUMBER,
      description: 'Total estimated protein in grams.',
    },
    carbsGrams: {
      type: Type.NUMBER,
      description: 'Total estimated carbohydrates in grams.',
    },
    fatGrams: {
      type: Type.NUMBER,
      description: 'Total estimated fat in grams.',
    },
    fiberGrams: {
      type: Type.NUMBER,
      description: 'Total estimated dietary fiber in grams.',
    },
    sugarGrams: {
      type: Type.NUMBER,
      description: 'Total estimated sugar in grams.',
    },
    sodiumMg: {
      type: Type.NUMBER,
      description: 'Estimated sodium in milligrams.',
    },
    confidenceLevel: {
      type: Type.STRING,
      description: 'Must be one of: high, medium, low.',
    },
    confidenceScore: {
      type: Type.NUMBER,
      description: 'Numeric confidence between 0.0 and 1.0.',
    },
    detectedItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          estimatedPortion: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          proteinGrams: { type: Type.NUMBER },
          carbsGrams: { type: Type.NUMBER },
          fatGrams: { type: Type.NUMBER },
        },
        required: ['name', 'estimatedPortion', 'calories', 'proteinGrams', 'carbsGrams', 'fatGrams'],
      },
      description: 'Individual food components detected in the meal.',
    },
    uncertaintyNotes: {
      type: Type.STRING,
      description:
        'Specific caveats about hidden ingredients (oils, sauces, butter), occlusion, lighting, or portion size assumptions.',
    },
  },
  required: [
    'isFoodImage',
    'summaryName',
    'estimatedServingSize',
    'totalCalories',
    'proteinGrams',
    'carbsGrams',
    'fatGrams',
    'fiberGrams',
    'sugarGrams',
    'sodiumMg',
    'confidenceLevel',
    'confidenceScore',
    'detectedItems',
    'uncertaintyNotes',
  ],
};

function normalizeConfidence(value: string): ConfidenceLevel {
  const lower = (value || '').toLowerCase();
  if (lower === 'high' || lower === 'medium' || lower === 'low') {
    return lower;
  }
  return 'low';
}

function round1(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 10) / 10;
}

export class GeminiNutritionProvider implements INutritionAIProvider {
  public readonly name = 'gemini';

  private getApiKey(): string {
    return (process.env.GEMINI_API_KEY || '').trim();
  }

  public getModelName(): string {
    const configured = (process.env.GEMINI_MODEL || '').trim();
    if (!configured || configured === 'gemini-2.5-flash' || configured === 'models/gemini-2.5-flash') {
      return 'gemini-3.5-flash-lite';
    }
    return configured;
  }

  public isConfigured(): boolean {
    const key = this.getApiKey();
    return Boolean(key && key !== 'your_google_gemini_api_key_here');
  }

  public async analyzeFoodImage(input: AnalyzeFoodImageInput): Promise<NutritionAnalysisResult> {
    if (!this.isConfigured()) {
      throw new AIProviderError(
        'AI_NOT_CONFIGURED',
        503,
        'Google Gemini API key is not configured on the server. Set GEMINI_API_KEY in backend/.env to enable AI food scanning.'
      );
    }

    const ai = new GoogleGenAI({ apiKey: this.getApiKey() });
    const model = this.getModelName();

    const promptLines = [
      'You are a careful nutrition analysis assistant for FitTrack AI.',
      'Analyze the provided image and estimate the nutritional breakdown of all visible food and drink items.',
      'If the image does NOT depict food or is completely unreadable/blurry, set isFoodImage=false (or confidenceLevel="low" if partially food), keep totals at 0 if not food, and explain clearly in uncertaintyNotes.',
      'For multi-item meals, list each distinct component in detectedItems and ensure totalCalories, proteinGrams, carbsGrams, and fatGrams accurately reflect the sum.',
      'Always mention assumptions about cooking oils, dressings, sauces, or container depth in uncertaintyNotes.',
    ];

    if (input.mealHint) {
      promptLines.push(`User-provided context/hint: "${input.mealHint.slice(0, 200)}"`);
    }

    try {
      const config: Record<string, unknown> = {
        responseMimeType: 'application/json',
        responseSchema: nutritionResponseSchema,
      };
      if (!model.startsWith('gemini-3')) {
        config.temperature = 0.15;
      }

      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            inlineData: {
              data: input.imageBuffer.toString('base64'),
              mimeType: input.mimeType,
            },
          },
          promptLines.join('\n'),
        ],
        config,
      });

      if (!response.text) {
        throw new AIProviderError(
          'AI_EMPTY_RESPONSE',
          502,
          'Gemini returned an empty response. Please try again with a clearer image.'
        );
      }

      const parsed = JSON.parse(response.text) as Record<string, unknown>;
      const detectedRaw = Array.isArray(parsed.detectedItems) ? parsed.detectedItems : [];

      return {
        isFoodImage: Boolean(parsed.isFoodImage),
        summaryName: String(parsed.summaryName || 'Unidentified Meal'),
        estimatedServingSize: String(parsed.estimatedServingSize || '1 serving (estimated)'),
        totalCalories: Math.round(round1(parsed.totalCalories)),
        proteinGrams: round1(parsed.proteinGrams),
        carbsGrams: round1(parsed.carbsGrams),
        fatGrams: round1(parsed.fatGrams),
        fiberGrams: round1(parsed.fiberGrams),
        sugarGrams: round1(parsed.sugarGrams),
        sodiumMg: Math.round(round1(parsed.sodiumMg)),
        confidenceLevel: normalizeConfidence(String(parsed.confidenceLevel || 'low')),
        confidenceScore: Math.min(1, Math.max(0, Number(parsed.confidenceScore) || 0)),
        detectedItems: detectedRaw.map((item: any) => ({
          name: String(item?.name || 'Food item'),
          estimatedPortion: String(item?.estimatedPortion || '1 serving'),
          calories: Math.round(round1(item?.calories)),
          proteinGrams: round1(item?.proteinGrams),
          carbsGrams: round1(item?.carbsGrams),
          fatGrams: round1(item?.fatGrams),
        })),
        uncertaintyNotes: String(
          parsed.uncertaintyNotes ||
            'Portion sizes and hidden cooking fats or sauces are visually estimated.'
        ),
        disclaimer: DISCLAIMER,
        provider: this.name,
        model,
      };
    } catch (error: unknown) {
      if (error instanceof AIProviderError) {
        throw error;
      }

      const err = error as { status?: number; message?: string };
      console.error('[GeminiNutritionProvider] Analysis error:', {
        model,
        status: err?.status,
        message: err?.message,
      });

      if (err?.status === 429) {
        throw new AIProviderError(
          'AI_RATE_LIMITED',
          429,
          'AI analysis rate limit reached. Please wait a moment and try again.'
        );
      }
      if (err?.status === 401 || err?.status === 403) {
        throw new AIProviderError(
          'AI_AUTH_FAILED',
          502,
          'Gemini API authentication failed. Please verify the server GEMINI_API_KEY configuration.'
        );
      }
      if (err?.status === 404) {
        throw new AIProviderError(
          'AI_MODEL_NOT_FOUND',
          502,
          `Configured Gemini model "${model}" is unavailable. Set GEMINI_MODEL=gemini-3.5-flash-lite on the server.`
        );
      }

      throw new AIProviderError(
        'AI_ANALYSIS_FAILED',
        502,
        'Unable to analyze the food image right now. You can retry or log the meal manually.'
      );
    }
  }
}
