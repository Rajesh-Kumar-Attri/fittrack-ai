import { factories } from '@strapi/strapi';
import { z } from 'zod';
import { estimateActivityCalories } from '../../../utils/nutrition';
import { createOwnedController } from '../../../utils/ownership';

const activityTypes = [
  'Walking',
  'Running',
  'Cycling',
  'Gym Workout',
  'Weight Training',
  'Swimming',
  'Yoga',
  'Sports',
  'HIIT',
  'Other',
] as const;

const createActivitySchema = z.object({
  activityType: z.enum(activityTypes),
  durationMinutes: z.coerce.number().int().min(1).max(1440),
  intensity: z.enum(['low', 'moderate', 'high']).default('moderate'),
  caloriesBurned: z.coerce.number().min(0).max(10000).optional(),
  isEstimated: z.boolean().optional().default(true),
  notes: z.string().max(1000).optional().nullable(),
  loggedAt: z.string().datetime().or(z.string().min(8)),
});

const updateActivitySchema = createActivitySchema.partial();

const base = createOwnedController({
  uid: 'api::activity-log.activity-log',
  defaultSort: { loggedAt: 'desc' },
  createSchema: createActivitySchema,
  updateSchema: updateActivitySchema,
  transformCreate: async (data, userId, strapi) => {
    if (data.caloriesBurned === undefined || data.caloriesBurned === null) {
      const profiles = await (strapi.documents('api::user-profile.user-profile') as any).findMany({
        filters: { user: { id: userId } },
        limit: 1,
      });
      const weightKg = profiles[0]?.weightKg ? Number(profiles[0].weightKg) : 70;
      const estimated = estimateActivityCalories({
        activityType: data.activityType,
        durationMinutes: data.durationMinutes,
        intensity: data.intensity,
        weightKg,
      });
      return {
        ...data,
        caloriesBurned: estimated,
        isEstimated: true,
      };
    }
    return data;
  },
});

export default factories.createCoreController('api::activity-log.activity-log', base);
