import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Dumbbell,
  Flame,
  Plus,
  Utensils,
  Sparkles,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CalorieRing } from '../components/ui/CalorieRing';
import { Badge, EmptyState, Skeleton } from '../components/ui/Feedback';
import { MealFormModal } from '../components/food/MealFormModal';
import { ActivityFormModal } from '../components/activity/ActivityFormModal';
import { analyticsApi } from '../api/services';
import { extractApiError } from '../api/client';
import { formatShortDate, formatTime, toLocalDateString } from '../utils/fitness';
import type { DashboardSummary } from '../types';

function MacroBar({
  label,
  consumed,
  target,
  colorClass,
}: {
  label: string;
  consumed: number;
  target: number;
  colorClass: string;
}) {
  const pct = Math.min(100, Math.round((consumed / Math.max(1, target)) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-300">{label}</span>
        <span className="font-mono tabular-nums text-zinc-400">
          <strong className="text-[#F5F7FA]">{consumed}g</strong> / {target}g
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);

  const todayStr = toLocalDateString();

  const fetchSummary = useCallback(async () => {
    try {
      setError('');
      const data = await analyticsApi.summary(todayStr);
      setSummary(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [todayStr]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return (
    <AppShell
      title={`Welcome back${summary?.profile?.fullName ? `, ${summary.profile.fullName.split(' ')[0]}` : ''}`}
      subtitle="Your daily nutrition balance, macros, and recent activity."
      actions={
        <>
          <Link to="/scanner">
            <Button variant="secondary" icon={<Camera className="h-4 w-4 text-[#B8FF2E]" />}>
              Scan Food
            </Button>
          </Link>
          <Button
            variant="secondary"
            icon={<Dumbbell className="h-4 w-4" />}
            onClick={() => setActivityModalOpen(true)}
          >
            Log Workout
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setMealModalOpen(true)}>
            Add Meal
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-72 md:col-span-2" />
          <Skeleton className="h-72 md:col-span-2" />
        </div>
      ) : error || !summary ? (
        <Card>
          <p className="text-sm text-rose-300">{error || 'No dashboard data available.'}</p>
          <Button className="mt-4" size="sm" onClick={fetchSummary}>
            Retry
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Top Metric KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-medium text-zinc-400">Daily Target</p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#F5F7FA]">
                {summary.targets.dailyCalorieTarget.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-500">kcal baseline goal</p>
            </Card>

            <Card>
              <p className="text-xs font-medium text-zinc-400">Calories Consumed</p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#F5F7FA]">
                {summary.today.caloriesConsumed.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {summary.today.mealCount} meal{summary.today.mealCount === 1 ? '' : 's'} logged today
              </p>
            </Card>

            <Card>
              <p className="text-xs font-medium text-zinc-400">Calories Burned</p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#B8FF2E]">
                {summary.today.caloriesBurned.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {summary.today.activeMinutes} active min ({summary.today.workoutCount} workouts)
              </p>
            </Card>

            <Card variant="light">
              <p className="text-xs font-medium text-zinc-600">Remaining Budget</p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0A0C0F]">
                {summary.today.remainingCalories.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-600">Target − Consumed + Burned</p>
            </Card>
          </div>

          {/* Energy Ring + Macros + Weekly Chart */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                    Today&apos;s Energy &amp; Macros
                  </h2>
                  <p className="text-xs text-zinc-400">Live progress toward daily targets</p>
                </div>
                <Flame className="h-5 w-5 text-[#B8FF2E]" />
              </div>

              <div className="flex justify-center py-2">
                <CalorieRing
                  consumed={summary.today.caloriesConsumed}
                  target={summary.targets.dailyCalorieTarget}
                  burned={summary.today.caloriesBurned}
                />
              </div>

              <div className="space-y-3.5 border-t border-white/[0.08] pt-4">
                <MacroBar
                  label="Protein"
                  consumed={summary.today.proteinConsumed}
                  target={summary.targets.proteinTargetG}
                  colorClass="bg-[#B8FF2E]"
                />
                <MacroBar
                  label="Carbohydrates"
                  consumed={summary.today.carbsConsumed}
                  target={summary.targets.carbsTargetG}
                  colorClass="bg-sky-400"
                />
                <MacroBar
                  label="Fat"
                  consumed={summary.today.fatConsumed}
                  target={summary.targets.fatTargetG}
                  colorClass="bg-amber-400"
                />
              </div>
            </Card>

            <Card className="lg:col-span-7 flex flex-col">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                    7-Day Calorie Intake vs Burned
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Compare daily intake against exercise expenditure
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#B8FF2E] hover:underline"
                >
                  Full Analytics
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.weeklyCalories.map((d) => ({
                      ...d,
                      label: formatShortDate(d.date),
                    }))}
                    margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#12151A',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F5F7FA',
                      }}
                    />
                    <Bar dataKey="consumed" name="Consumed (kcal)" fill="#F5F7FA" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="burned" name="Burned (kcal)" fill="#B8FF2E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Recent Meals & Recent Workouts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-[#B8FF2E]" />
                  <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                    Recent Meals
                  </h2>
                </div>
                <Link to="/food" className="text-xs font-medium text-zinc-400 hover:text-white">
                  View all
                </Link>
              </div>

              {summary.recentFoods.length === 0 ? (
                <EmptyState
                  icon={<Utensils className="h-5 w-5" />}
                  title="No meals logged yet"
                  description="Log your first meal manually or scan a dish with Google Gemini AI."
                  action={
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setMealModalOpen(true)}>
                        Add Meal
                      </Button>
                      <Link to="/scanner">
                        <Button size="sm" variant="outline">
                          AI Scanner
                        </Button>
                      </Link>
                    </div>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {summary.recentFoods.map((item) => (
                    <div
                      key={item.documentId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D1015] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-[#F5F7FA]">
                            {item.foodName}
                          </p>
                          {item.source === 'ai_scanner' && (
                            <Badge tone="lime">
                              <Sparkles className="h-2.5 w-2.5" />
                              AI
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {item.mealCategory} &bull; {item.servingSize} &bull;{' '}
                          {formatTime(item.loggedAt)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#F5F7FA]">
                          {Math.round(item.calories)} kcal
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          P {item.protein}g &bull; C {item.carbs}g &bull; F {item.fat}g
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-[#B8FF2E]" />
                  <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                    Recent Workouts
                  </h2>
                </div>
                <Link to="/activities" className="text-xs font-medium text-zinc-400 hover:text-white">
                  View all
                </Link>
              </div>

              {summary.recentActivities.length === 0 ? (
                <EmptyState
                  icon={<Dumbbell className="h-5 w-5" />}
                  title="No workouts logged yet"
                  description="Record walking, running, weight training, or yoga to track calories burned."
                  action={
                    <Button size="sm" onClick={() => setActivityModalOpen(true)}>
                      Log Workout
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {summary.recentActivities.map((act) => (
                    <div
                      key={act.documentId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D1015] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-[#F5F7FA]">
                            {act.activityType}
                          </p>
                          <Badge tone="neutral" className="capitalize">
                            {act.intensity}
                          </Badge>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                          <Clock className="h-3 w-3" />
                          {act.durationMinutes} min &bull; {formatShortDate(act.loggedAt)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#B8FF2E]">
                          -{Math.round(act.caloriesBurned)} kcal
                        </p>
                        {act.isEstimated && (
                          <p className="text-[10px] text-zinc-500">Approx. MET</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <MealFormModal
        open={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        defaultDate={todayStr}
        onSaved={fetchSummary}
      />

      <ActivityFormModal
        open={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        onSaved={fetchSummary}
      />
    </AppShell>
  );
}
