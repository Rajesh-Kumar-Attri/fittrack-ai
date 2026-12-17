import type { Core } from '@strapi/strapi';
import type { Context } from 'koa';
import { getAuthenticatedUserId, stripUserRelation } from '../../../utils/ownership';

function toDateKey(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function getLastNDaysKeys(days: number, anchorDateStr?: string): string[] {
  const anchor = anchorDateStr ? new Date(`${anchorDateStr}T12:00:00.000Z`) : new Date();
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(anchor);
    d.setUTCDate(anchor.getUTCDate() - i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async summary(ctx: Context) {
    const userId = getAuthenticatedUserId(ctx);
    if (!userId) return ctx.unauthorized('Authentication required.');

    const queryDate = typeof ctx.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.date)
      ? ctx.query.date
      : new Date().toISOString().slice(0, 10);

    const dayStart = `${queryDate}T00:00:00.000Z`;
    const dayEnd = `${queryDate}T23:59:59.999Z`;
    const weekKeys = getLastNDaysKeys(7, queryDate);
    const weekStart = `${weekKeys[0]}T00:00:00.000Z`;

    const profileDocs = strapi.documents('api::user-profile.user-profile') as any;
    const goalDocs = strapi.documents('api::fitness-goal.fitness-goal') as any;
    const foodDocs = strapi.documents('api::food-log.food-log') as any;
    const activityDocs = strapi.documents('api::activity-log.activity-log') as any;

    const [profiles, goals, weekFoodLogs, weekActivityLogs, recentFoods, recentActivities] =
      await Promise.all([
        profileDocs.findMany({ filters: { user: { id: userId } }, limit: 1 }),
        goalDocs.findMany({ filters: { user: { id: userId }, isActive: true }, limit: 1 }),
        foodDocs.findMany({
          filters: {
            user: { id: userId },
            loggedAt: { $gte: weekStart, $lte: dayEnd },
          },
          sort: { loggedAt: 'desc' },
          limit: 500,
        }),
        activityDocs.findMany({
          filters: {
            user: { id: userId },
            loggedAt: { $gte: weekStart, $lte: dayEnd },
          },
          sort: { loggedAt: 'desc' },
          limit: 500,
        }),
        foodDocs.findMany({
          filters: { user: { id: userId } },
          sort: { loggedAt: 'desc' },
          limit: 5,
        }),
        activityDocs.findMany({
          filters: { user: { id: userId } },
          sort: { loggedAt: 'desc' },
          limit: 5,
        }),
      ]);

    const profile = profiles[0] ? stripUserRelation(profiles[0]) : null;
    const activeGoal = goals[0] ? stripUserRelation(goals[0]) : null;

    const dailyCalorieTarget = Number(activeGoal?.dailyCalorieTarget ?? profile?.dailyCalorieTarget ?? 2000);
    const proteinTargetG = Number(activeGoal?.proteinTargetG ?? profile?.proteinTargetG ?? 140);
    const carbsTargetG = Number(activeGoal?.carbsTargetG ?? profile?.carbsTargetG ?? 220);
    const fatTargetG = Number(activeGoal?.fatTargetG ?? profile?.fatTargetG ?? 65);

    const todayFoods = weekFoodLogs.filter((f: any) => f.loggedAt >= dayStart && f.loggedAt <= dayEnd);
    const todayActivities = weekActivityLogs.filter((a: any) => a.loggedAt >= dayStart && a.loggedAt <= dayEnd);

    const caloriesConsumed = Math.round(
      todayFoods.reduce((sum: number, f: any) => sum + Number(f.calories || 0), 0)
    );
    const proteinConsumed = Math.round(
      todayFoods.reduce((sum: number, f: any) => sum + Number(f.protein || 0), 0) * 10
    ) / 10;
    const carbsConsumed = Math.round(
      todayFoods.reduce((sum: number, f: any) => sum + Number(f.carbs || 0), 0) * 10
    ) / 10;
    const fatConsumed = Math.round(
      todayFoods.reduce((sum: number, f: any) => sum + Number(f.fat || 0), 0) * 10
    ) / 10;
    const fiberConsumed = Math.round(
      todayFoods.reduce((sum: number, f: any) => sum + Number(f.fiber || 0), 0) * 10
    ) / 10;

    const caloriesBurned = Math.round(
      todayActivities.reduce((sum: number, a: any) => sum + Number(a.caloriesBurned || 0), 0)
    );
    const activeMinutes = todayActivities.reduce(
      (sum: number, a: any) => sum + Number(a.durationMinutes || 0),
      0
    );

    const netCalories = caloriesConsumed - caloriesBurned;
    const remainingCalories = dailyCalorieTarget - caloriesConsumed + caloriesBurned;

    const weeklyMap = new Map<string, { date: string; consumed: number; burned: number; target: number }>();
    for (const key of weekKeys) {
      weeklyMap.set(key, { date: key, consumed: 0, burned: 0, target: dailyCalorieTarget });
    }
    for (const f of weekFoodLogs) {
      const k = toDateKey(f.loggedAt);
      const bucket = weeklyMap.get(k);
      if (bucket) bucket.consumed += Number(f.calories || 0);
    }
    for (const a of weekActivityLogs) {
      const k = toDateKey(a.loggedAt);
      const bucket = weeklyMap.get(k);
      if (bucket) bucket.burned += Number(a.caloriesBurned || 0);
    }

    ctx.body = {
      data: {
        date: queryDate,
        profile,
        activeGoal,
        targets: {
          dailyCalorieTarget,
          proteinTargetG,
          carbsTargetG,
          fatTargetG,
        },
        today: {
          caloriesConsumed,
          caloriesBurned,
          netCalories,
          remainingCalories,
          proteinConsumed,
          carbsConsumed,
          fatConsumed,
          fiberConsumed,
          activeMinutes,
          mealCount: todayFoods.length,
          workoutCount: todayActivities.length,
        },
        weeklyCalories: Array.from(weeklyMap.values()).map((d) => ({
          ...d,
          consumed: Math.round(d.consumed),
          burned: Math.round(d.burned),
        })),
        recentFoods: recentFoods.map(stripUserRelation),
        recentActivities: recentActivities.map(stripUserRelation),
      },
    };
  },

  async trends(ctx: Context) {
    const userId = getAuthenticatedUserId(ctx);
    if (!userId) return ctx.unauthorized('Authentication required.');

    const rangeParam = ctx.query.range === '30d' ? 30 : 7;
    const dateKeys = getLastNDaysKeys(rangeParam);
    const rangeStart = `${dateKeys[0]}T00:00:00.000Z`;
    const rangeEnd = `${dateKeys[dateKeys.length - 1]}T23:59:59.999Z`;

    const profileDocs = strapi.documents('api::user-profile.user-profile') as any;
    const goalDocs = strapi.documents('api::fitness-goal.fitness-goal') as any;
    const foodDocs = strapi.documents('api::food-log.food-log') as any;
    const activityDocs = strapi.documents('api::activity-log.activity-log') as any;
    const weightDocs = strapi.documents('api::weight-history.weight-history') as any;

    const [profiles, goals, foodLogs, activityLogs, weightEntries] = await Promise.all([
      profileDocs.findMany({ filters: { user: { id: userId } }, limit: 1 }),
      goalDocs.findMany({ filters: { user: { id: userId }, isActive: true }, limit: 1 }),
      foodDocs.findMany({
        filters: { user: { id: userId }, loggedAt: { $gte: rangeStart, $lte: rangeEnd } },
        sort: { loggedAt: 'asc' },
        limit: 1000,
      }),
      activityDocs.findMany({
        filters: { user: { id: userId }, loggedAt: { $gte: rangeStart, $lte: rangeEnd } },
        sort: { loggedAt: 'asc' },
        limit: 1000,
      }),
      weightDocs.findMany({
        filters: { user: { id: userId } },
        sort: { recordedAt: 'asc' },
        limit: 120,
      }),
    ]);

    const profile = profiles[0] || null;
    const activeGoal = goals[0] || null;
    const dailyCalorieTarget = Number(activeGoal?.dailyCalorieTarget ?? profile?.dailyCalorieTarget ?? 2000);
    const weeklyWorkoutTarget = Number(activeGoal?.weeklyWorkoutTarget ?? 4);

    const dailyMap = new Map<
      string,
      {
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
      }
    >();

    for (const k of dateKeys) {
      dailyMap.set(k, {
        date: k,
        consumed: 0,
        burned: 0,
        net: 0,
        target: dailyCalorieTarget,
        protein: 0,
        carbs: 0,
        fat: 0,
        workouts: 0,
        workoutMinutes: 0,
      });
    }

    const mealCategoryMap: Record<string, number> = {
      Breakfast: 0,
      Lunch: 0,
      Dinner: 0,
      Snacks: 0,
    };

    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    for (const f of foodLogs) {
      const k = toDateKey(f.loggedAt);
      const bucket = dailyMap.get(k);
      const cals = Number(f.calories || 0);
      const p = Number(f.protein || 0);
      const c = Number(f.carbs || 0);
      const fat = Number(f.fat || 0);
      if (bucket) {
        bucket.consumed += cals;
        bucket.protein += p;
        bucket.carbs += c;
        bucket.fat += fat;
      }
      totalProtein += p;
      totalCarbs += c;
      totalFat += fat;
      const cat = String(f.mealCategory || 'Snacks');
      mealCategoryMap[cat] = (mealCategoryMap[cat] || 0) + cals;
    }

    const activityTypeMap = new Map<string, { activityType: string; sessions: number; minutes: number; calories: number }>();

    for (const a of activityLogs) {
      const k = toDateKey(a.loggedAt);
      const bucket = dailyMap.get(k);
      const burned = Number(a.caloriesBurned || 0);
      const mins = Number(a.durationMinutes || 0);
      if (bucket) {
        bucket.burned += burned;
        bucket.workouts += 1;
        bucket.workoutMinutes += mins;
      }
      const type = String(a.activityType || 'Other');
      const prev = activityTypeMap.get(type) || {
        activityType: type,
        sessions: 0,
        minutes: 0,
        calories: 0,
      };
      prev.sessions += 1;
      prev.minutes += mins;
      prev.calories += burned;
      activityTypeMap.set(type, prev);
    }

    const dailySeries = Array.from(dailyMap.values()).map((d) => ({
      ...d,
      consumed: Math.round(d.consumed),
      burned: Math.round(d.burned),
      net: Math.round(d.consumed - d.burned),
      protein: Math.round(d.protein * 10) / 10,
      carbs: Math.round(d.carbs * 10) / 10,
      fat: Math.round(d.fat * 10) / 10,
    }));

    const loggedDays = dailySeries.filter((d) => d.consumed > 0);
    const onTargetDays = loggedDays.filter(
      (d) => Math.abs(d.consumed - dailyCalorieTarget) <= dailyCalorieTarget * 0.15
    ).length;

    const last7Workouts = dailySeries.slice(-7).reduce((s, d) => s + d.workouts, 0);
    const avgCaloriesConsumed = loggedDays.length
      ? Math.round(loggedDays.reduce((s, d) => s + d.consumed, 0) / loggedDays.length)
      : 0;
    const totalCaloriesBurned = dailySeries.reduce((s, d) => s + d.burned, 0);

    ctx.body = {
      data: {
        range: rangeParam === 30 ? '30d' : '7d',
        dailySeries,
        macroBreakdown: [
          { name: 'Protein', grams: Math.round(totalProtein), calories: Math.round(totalProtein * 4) },
          { name: 'Carbs', grams: Math.round(totalCarbs), calories: Math.round(totalCarbs * 4) },
          { name: 'Fat', grams: Math.round(totalFat), calories: Math.round(totalFat * 9) },
        ],
        mealCategoryBreakdown: Object.entries(mealCategoryMap).map(([category, calories]) => ({
          category,
          calories: Math.round(calories),
        })),
        activityBreakdown: Array.from(activityTypeMap.values()).map((item) => ({
          ...item,
          calories: Math.round(item.calories),
        })),
        weightProgression: weightEntries.map((w: any) => ({
          documentId: w.documentId,
          date: toDateKey(w.recordedAt),
          recordedAt: w.recordedAt,
          weightKg: Number(w.weightKg),
          note: w.note || null,
        })),
        goalStats: {
          dailyCalorieTarget,
          avgCaloriesConsumed,
          totalCaloriesBurned,
          loggedDaysCount: loggedDays.length,
          calorieAdherencePct: loggedDays.length
            ? Math.round((onTargetDays / loggedDays.length) * 100)
            : 0,
          weeklyWorkoutsCompleted: last7Workouts,
          weeklyWorkoutTarget,
          workoutGoalPct: Math.min(100, Math.round((last7Workouts / weeklyWorkoutTarget) * 100)),
          currentWeightKg: profile ? Number(profile.weightKg) : null,
          targetWeightKg: profile ? Number(profile.targetWeightKg) : null,
        },
      },
    };
  },
});
