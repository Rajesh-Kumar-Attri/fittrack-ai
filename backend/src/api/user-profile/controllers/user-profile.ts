import { factories } from '@strapi/strapi';
import type { Core } from '@strapi/strapi';
import type { Context } from 'koa';
import { z } from 'zod';
import { calculateNutritionTargets } from '../../../utils/nutrition';
import {
  getAuthenticatedUserId,
  parseZodOrThrow,
  stripOwnershipFields,
  stripUserRelation,
} from '../../../utils/ownership';

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  age: z.coerce.number().int().min(13).max(120),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).default('prefer_not_to_say'),
  heightCm: z.coerce.number().min(80).max(260),
  weightKg: z.coerce.number().min(25).max(350),
  targetWeightKg: z.coerce.number().min(25).max(350),
  fitnessGoal: z.enum(['lose_weight', 'maintain_weight', 'gain_muscle']),
  activityLevel: z.enum([
    'sedentary',
    'lightly_active',
    'moderately_active',
    'very_active',
    'athlete',
  ]),
  dailyCalorieTarget: z.coerce.number().int().min(1000).max(8000).optional(),
  proteinTargetG: z.coerce.number().int().min(20).max(600).optional(),
  carbsTargetG: z.coerce.number().int().min(20).max(1000).optional(),
  fatTargetG: z.coerce.number().int().min(15).max(400).optional(),
  weeklyWorkoutTarget: z.coerce.number().int().min(1).max(14).optional(),
  recalculateTargets: z.boolean().optional(),
});

const partialProfileSchema = profileSchema.partial();

async function syncGoalAndWeight(
  strapi: Core.Strapi,
  userId: number,
  profile: Record<string, unknown>,
  previousWeight: number | null,
  weeklyWorkoutTarget?: number
) {
  const weightKg = Number(profile.weightKg);
  if (previousWeight === null || Math.abs(weightKg - previousWeight) >= 0.05) {
    await (strapi.documents('api::weight-history.weight-history') as any).create({
      data: {
        user: userId,
        weightKg,
        recordedAt: new Date().toISOString(),
        note: previousWeight === null ? 'Initial onboarding weight' : 'Updated via profile',
      },
    });
  }

  const goalDocs = strapi.documents('api::fitness-goal.fitness-goal') as any;
  const activeGoals = await goalDocs.findMany({
    filters: { user: { id: userId }, isActive: true },
  });

  if (activeGoals.length > 0) {
    await goalDocs.update({
      documentId: activeGoals[0].documentId,
      data: {
        goalType: profile.fitnessGoal,
        targetWeightKg: Number(profile.targetWeightKg),
        dailyCalorieTarget: Number(profile.dailyCalorieTarget),
        proteinTargetG: Number(profile.proteinTargetG),
        carbsTargetG: Number(profile.carbsTargetG),
        fatTargetG: Number(profile.fatTargetG),
        ...(weeklyWorkoutTarget ? { weeklyWorkoutTarget } : {}),
      },
    });
  } else {
    await goalDocs.create({
      data: {
        user: userId,
        goalType: profile.fitnessGoal,
        startWeightKg: weightKg,
        targetWeightKg: Number(profile.targetWeightKg),
        dailyCalorieTarget: Number(profile.dailyCalorieTarget),
        proteinTargetG: Number(profile.proteinTargetG),
        carbsTargetG: Number(profile.carbsTargetG),
        fatTargetG: Number(profile.fatTargetG),
        weeklyWorkoutTarget: weeklyWorkoutTarget || 4,
        isActive: true,
      },
    });
  }
}

export default factories.createCoreController(
  'api::user-profile.user-profile',
  ({ strapi }) => ({
    async me(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const docs = strapi.documents('api::user-profile.user-profile') as any;
      const profiles = await docs.findMany({
        filters: { user: { id: userId } },
        limit: 1,
      });

      ctx.body = {
        data: profiles[0] ? stripUserRelation(profiles[0]) : null,
      };
    },

    async upsertMe(ctx: Context) {
      const userId = getAuthenticatedUserId(ctx);
      if (!userId) return ctx.unauthorized('Authentication required.');

      const rawBody = (ctx.request.body as { data?: unknown })?.data ?? ctx.request.body;
      const sanitized = stripOwnershipFields(
        (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>
      );

      const docs = strapi.documents('api::user-profile.user-profile') as any;
      const existingList = await docs.findMany({
        filters: { user: { id: userId } },
        limit: 1,
      });
      const existing = existingList[0] || null;

      const validated = parseZodOrThrow(
        existing ? partialProfileSchema : profileSchema,
        sanitized,
        ctx
      );
      if (!validated) return;

      const merged = {
        ...(existing || {}),
        ...validated,
      } as Record<string, unknown>;

      const shouldRecalculate =
        !existing ||
        validated.recalculateTargets === true ||
        !validated.dailyCalorieTarget;

      let targets = {
        dailyCalorieTarget: Number(merged.dailyCalorieTarget || 2000),
        proteinTargetG: Number(merged.proteinTargetG || 140),
        carbsTargetG: Number(merged.carbsTargetG || 220),
        fatTargetG: Number(merged.fatTargetG || 65),
      };

      if (shouldRecalculate && validated.recalculateTargets !== false) {
        const computed = calculateNutritionTargets({
          age: Number(merged.age),
          gender: (merged.gender as any) || 'prefer_not_to_say',
          heightCm: Number(merged.heightCm),
          weightKg: Number(merged.weightKg),
          fitnessGoal: merged.fitnessGoal as any,
          activityLevel: merged.activityLevel as any,
        });
        targets = {
          dailyCalorieTarget: validated.dailyCalorieTarget && !validated.recalculateTargets
            ? validated.dailyCalorieTarget
            : computed.dailyCalorieTarget,
          proteinTargetG: validated.proteinTargetG && !validated.recalculateTargets
            ? validated.proteinTargetG
            : computed.proteinTargetG,
          carbsTargetG: validated.carbsTargetG && !validated.recalculateTargets
            ? validated.carbsTargetG
            : computed.carbsTargetG,
          fatTargetG: validated.fatTargetG && !validated.recalculateTargets
            ? validated.fatTargetG
            : computed.fatTargetG,
        };
      }

      const weeklyWorkoutTarget = validated.weeklyWorkoutTarget;
      const payload: Record<string, unknown> = {
        fullName: merged.fullName,
        age: Number(merged.age),
        gender: merged.gender || 'prefer_not_to_say',
        heightCm: Number(merged.heightCm),
        weightKg: Number(merged.weightKg),
        targetWeightKg: Number(merged.targetWeightKg),
        fitnessGoal: merged.fitnessGoal,
        activityLevel: merged.activityLevel,
        dailyCalorieTarget: targets.dailyCalorieTarget,
        proteinTargetG: targets.proteinTargetG,
        carbsTargetG: targets.carbsTargetG,
        fatTargetG: targets.fatTargetG,
        onboardingCompleted: true,
      };

      const previousWeight = existing ? Number(existing.weightKg) : null;
      const saved = existing
        ? await docs.update({ documentId: existing.documentId, data: payload })
        : await docs.create({ data: { ...payload, user: userId } });

      await syncGoalAndWeight(strapi, userId, saved, previousWeight, weeklyWorkoutTarget);

      ctx.status = existing ? 200 : 201;
      ctx.body = { data: stripUserRelation(saved) };
    },

    async find(ctx: Context) {
      return (this as any).me(ctx);
    },

    async create(ctx: Context) {
      return (this as any).upsertMe(ctx);
    },

    async update(ctx: Context) {
      return (this as any).upsertMe(ctx);
    },
  })
);
