import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Scale, Target, TrendingUp, Activity } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/FormControls';
import { EmptyState, Modal, Skeleton } from '../components/ui/Feedback';
import { analyticsApi, weightApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatShortDate, toLocalDateTimeInput } from '../utils/fitness';
import type { AnalyticsTrends } from '../types';

const MACRO_COLORS = ['#B8FF2E', '#38BDF8', '#FBBF24'];

export function AnalyticsPage() {
  const { refreshProfile } = useAuth();
  const { toast } = useToast();

  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [trends, setTrends] = useState<AnalyticsTrends | null>(null);
  const [loading, setLoading] = useState(true);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [weightValue, setWeightValue] = useState('');
  const [weightNote, setWeightNote] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);

  const loadTrends = useCallback(async () => {
    setLoading(true);
    try {
      const data = await analyticsApi.trends(range);
      setTrends(data);
    } catch (err) {
      toast({
        title: 'Failed to load analytics',
        description: extractApiError(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [range, toast]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weightValue);
    if (!w || w < 25 || w > 350) return;

    setSavingWeight(true);
    try {
      await weightApi.create({
        weightKg: w,
        recordedAt: new Date(toLocalDateTimeInput()).toISOString(),
        note: weightNote.trim() || null,
      });
      toast({ title: 'Weight logged', description: `${w} kg recorded.`, variant: 'success' });
      setWeightModalOpen(false);
      setWeightValue('');
      setWeightNote('');
      await Promise.all([loadTrends(), refreshProfile()]);
    } catch (err) {
      toast({ title: 'Failed to log weight', description: extractApiError(err), variant: 'error' });
    } finally {
      setSavingWeight(false);
    }
  };

  return (
    <AppShell
      title="Progress Analytics"
      subtitle="Live trends computed directly from your nutrition, activity, and weight history."
      actions={
        <>
          <div className="inline-flex rounded-xl border border-white/10 bg-[#12151A] p-1">
            {(['7d', '30d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  range === r
                    ? 'bg-[#B8FF2E] text-[#0A0C0F]'
                    : 'text-zinc-400 hover:text-[#F5F7FA]'
                }`}
              >
                {r === '7d' ? '7 Days' : '30 Days'}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setWeightValue(
                trends?.goalStats.currentWeightKg ? String(trends.goalStats.currentWeightKg) : ''
              );
              setWeightModalOpen(true);
            }}
          >
            Log Weight
          </Button>
        </>
      }
    >
      {loading || !trends ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Skeleton className="h-32 md:col-span-2" />
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Goal Completion KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="sm">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Avg Daily Intake</span>
                <TrendingUp className="h-4 w-4 text-[#B8FF2E]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F5F7FA]">
                {trends.goalStats.avgCaloriesConsumed.toLocaleString()} kcal
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Target: {trends.goalStats.dailyCalorieTarget.toLocaleString()} kcal
              </p>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Calorie Adherence</span>
                <Target className="h-4 w-4 text-[#B8FF2E]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#B8FF2E]">
                {trends.goalStats.calorieAdherencePct}%
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Across {trends.goalStats.loggedDaysCount} logged day(s)
              </p>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Weekly Workout Goal</span>
                <Activity className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F5F7FA]">
                {trends.goalStats.weeklyWorkoutsCompleted} / {trends.goalStats.weeklyWorkoutTarget}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {trends.goalStats.workoutGoalPct}% completion this week
              </p>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Current / Target Weight</span>
                <Scale className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F5F7FA]">
                {trends.goalStats.currentWeightKg ?? '—'} kg
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Goal: {trends.goalStats.targetWeightKg ?? '—'} kg
              </p>
            </Card>
          </div>

          {/* Calorie Trend & Weight Progression */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                Calorie Intake vs Burned Trend
              </h2>
              <p className="mb-4 text-xs text-zinc-400">
                Daily calories consumed compared with target and exercise burn
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trends.dailySeries.map((d) => ({
                      ...d,
                      label: formatShortDate(d.date),
                    }))}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="consumedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F5F7FA" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#F5F7FA" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="burnedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B8FF2E" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#B8FF2E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#12151A',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="consumed"
                      name="Consumed (kcal)"
                      stroke="#F5F7FA"
                      strokeWidth={2}
                      fill="url(#consumedGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="burned"
                      name="Burned (kcal)"
                      stroke="#B8FF2E"
                      strokeWidth={2}
                      fill="url(#burnedGrad)"
                    />
                    <Line
                      type="monotone"
                      dataKey="target"
                      name="Target (kcal)"
                      stroke="#71717A"
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                Weight Progression
              </h2>
              <p className="mb-4 text-xs text-zinc-400">
                Recorded body weight trajectory over time
              </p>
              {trends.weightProgression.length === 0 ? (
                <EmptyState
                  icon={<Scale className="h-5 w-5" />}
                  title="No weight entries yet"
                  description="Log your weight periodically to visualize trend velocity."
                />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={trends.weightProgression.map((w) => ({
                        ...w,
                        label: formatShortDate(w.date),
                      }))}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="label" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis
                        domain={['dataMin - 2', 'dataMax + 2']}
                        stroke="#71717A"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#12151A',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weightKg"
                        name="Weight (kg)"
                        stroke="#B8FF2E"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#B8FF2E' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Macro Breakdown & Workout Frequency */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                Nutritional Macro Breakdown
              </h2>
              <p className="mb-4 text-xs text-zinc-400">
                Caloric share from protein, carbohydrates, and fat
              </p>

              {trends.macroBreakdown.every((m) => m.calories === 0) ? (
                <EmptyState
                  icon={<TrendingUp className="h-5 w-5" />}
                  title="No nutrition data in this period"
                  description="Log meals to visualize your protein, carb, and fat ratios."
                />
              ) : (
                <div className="grid items-center gap-4 sm:grid-cols-2">
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={trends.macroBreakdown}
                          dataKey="calories"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {trends.macroBreakdown.map((entry, idx) => (
                            <Cell key={entry.name} fill={MACRO_COLORS[idx % MACRO_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#12151A',
                            borderColor: 'rgba(255,255,255,0.12)',
                            borderRadius: '12px',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    {trends.macroBreakdown.map((m, idx) => (
                      <div
                        key={m.name}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D1015] px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2 text-zinc-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: MACRO_COLORS[idx % MACRO_COLORS.length] }}
                          />
                          {m.name}
                        </span>
                        <span className="font-mono font-semibold text-[#F5F7FA]">
                          {m.grams}g
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-7">
              <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                Workout Frequency &amp; Active Minutes
              </h2>
              <p className="mb-4 text-xs text-zinc-400">
                Daily active workout duration over the selected period
              </p>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trends.dailySeries.map((d) => ({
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
                      }}
                    />
                    <Bar dataKey="workoutMinutes" name="Active Minutes" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        title="Log Weight Measurement"
        subtitle="Adds a timestamped entry to your Weight History and updates your profile."
      >
        <form onSubmit={handleLogWeight} className="space-y-4">
          <Input
            label="Weight"
            type="number"
            step="0.1"
            min={25}
            max={350}
            value={weightValue}
            onChange={(e) => setWeightValue(e.target.value)}
            required
            rightElement="kg"
          />
          <Input
            label="Note (optional)"
            placeholder="Morning weigh-in"
            value={weightNote}
            onChange={(e) => setWeightNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setWeightModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingWeight}>
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
