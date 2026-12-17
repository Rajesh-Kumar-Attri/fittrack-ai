import { factories } from '@strapi/strapi';
import { z } from 'zod';
import { createOwnedController } from '../../../utils/ownership';

const createGoalSchema = z.object({
  goalType: z.enum(['lose_weight', 'maintain_weight', 'gain_muscle']),
  startWeightKg: z.coerce.number().min(25).max(350),
  targetWeightKg: z.coerce.number().min(25).max(350),
  dailyCalorieTarget: z.coerce.number().int().min(1000).max(8000),
  proteinTargetG: z.coerce.number().int().min(20).max(600).default(140),
  carbsTargetG: z.coerce.number().int().min(20).max(1000).default(220),
  fatTargetG: z.coerce.number().int().min(15).max(400).default(65),
  weeklyWorkoutTarget: z.coerce.number().int().min(1).max(14).default(4),
  targetDate: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

const updateGoalSchema = createGoalSchema.partial();

const base = createOwnedController({
  uid: 'api::fitness-goal.fitness-goal',
  createSchema: createGoalSchema,
  updateSchema: updateGoalSchema,
  transformCreate: async (data, userId, strapi) => {
    if (data.isActive !== false) {
      const docs = strapi.documents('api::fitness-goal.fitness-goal') as any;
      const activeGoals = await docs.findMany({
        filters: { user: { id: userId }, isActive: true },
      });
      await Promise.all(
        activeGoals.map((g: { documentId: string }) =>
          docs.update({ documentId: g.documentId, data: { isActive: false } })
        )
      );
    }
    return data;
  },
});

export default factories.createCoreController('api::fitness-goal.fitness-goal', base);
