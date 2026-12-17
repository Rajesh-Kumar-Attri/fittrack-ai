import { GeminiNutritionProvider } from './gemini.provider';
import type { INutritionAIProvider } from './provider';

export * from './types';
export * from './provider';

const providers: Record<string, () => INutritionAIProvider> = {
  gemini: () => new GeminiNutritionProvider(),
};

/**
 * Returns the configured modular AI nutrition provider.
 * Additional providers (e.g., OpenAI, Claude) can be registered in `providers`.
 */
export function getNutritionAIProvider(): INutritionAIProvider {
  const providerName = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const factory = providers[providerName] || providers.gemini;
  return factory();
}
