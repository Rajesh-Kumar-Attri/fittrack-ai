import { factories } from '@strapi/strapi';
import { z } from 'zod';
import { createOwnedController } from '../../../utils/ownership';

const createFoodSchema = z.object({
  foodName: z.string().trim().min(1).max(180),
  servingSize: z.string().trim().min(1).max(120),
  calories: z.coerce.number().min(0).max(10000),
  protein: z.coerce.number().min(0).max(1000),
  carbs: z.coerce.number().min(0).max(1500),
  fat: z.coerce.number().min(0).max(1000),
  fiber: z.coerce.number().min(0).max(500).optional().default(0),
  mealCategory: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snacks']).default('Lunch'),
  loggedAt: z.string().datetime().or(z.string().min(8)),
  source: z.enum(['manual', 'ai_scanner']).optional().default('manual'),
  aiConfidence: z.string().max(40).optional().nullable(),
  aiNotes: z.string().max(1500).optional().nullable(),
  imageUrl: z.string().max(500).optional().nullable(),
  detectedItems: z.any().optional().nullable(),
});

const updateFoodSchema = createFoodSchema.partial();

const base = createOwnedController({
  uid: 'api::food-log.food-log',
  defaultSort: { loggedAt: 'desc' },
  createSchema: createFoodSchema,
  updateSchema: updateFoodSchema,
});

export default factories.createCoreController('api::food-log.food-log', base);
