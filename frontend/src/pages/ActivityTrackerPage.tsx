import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Dumbbell, Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge, EmptyState, Skeleton } from '../components/ui/Feedback';
import { ActivityFormModal } from '../components/activity/ActivityFormModal';
import { activityApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatShortDate, formatTime } from '../utils/fitness';
import type { ActivityLog } from '../types';

export function ActivityTrackerPage() {
  const { toast } = useToast();
  const [dateFilter, setDateFilter] = useState('');
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<ActivityLog | null>(null);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const items = await activityApi.list({
        date: dateFilter || undefined,
        pageSize: 100,
      });
      setLogs(items);
    } catch (err) {
      toast({
        title: 'Failed to load activities',
        description: extractApiError(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [dateFilter, toast]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const totals = useMemo(
    () =>
      logs.reduce(
        (acc, item) => ({
          sessions: acc.sessions + 1,
          minutes: acc.minutes + Number(item.durationMinutes || 0),
          calories: acc.calories + Number(item.caloriesBurned || 0),
        }),
        { sessions: 0, minutes: 0, calories: 0 }
      ),
    [logs]
  );

  const handleDelete = async (act: ActivityLog) => {
    try {
      await activityApi.remove(act.documentId);
      setLogs((prev) => prev.filter((item) => item.documentId !== act.documentId));
      toast({ title: 'Activity removed', description: act.activityType, variant: 'info' });
    } catch (err) {
      toast({ title: 'Delete failed', description: extractApiError(err), variant: 'error' });
    }
  };

  return (
    <AppShell
      title="Activity & Workouts"
      subtitle="Log physical training, duration, intensity, and approximate calorie expenditure."
      actions={
        <Button
          icon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setEditingLog(null);
            setModalOpen(true);
          }}
        >
          Log Workout
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card padding="sm">
            <p className="text-xs text-zinc-400">Logged Sessions</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F5F7FA]">
              {totals.sessions}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-zinc-400">Total Active Duration</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#F5F7FA]">
              {totals.minutes} <span className="text-sm font-normal text-zinc-400">min</span>
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-zinc-400">Calories Burned</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#B8FF2E]">
              {Math.round(totals.calories).toLocaleString()}{' '}
              <span className="text-sm font-normal text-zinc-400">kcal</span>
            </p>
          </Card>
        </div>

        <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0E1116] px-3 py-1.5 text-sm text-[#F5F7FA] focus:border-[#B8FF2E]/70 focus:outline-none"
            />
            {dateFilter && (
              <Button variant="ghost" size="sm" onClick={() => setDateFilter('')}>
                Show All Recent
              </Button>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            Calorie burns calculated automatically use standard MET approximations and are marked
            accordingly.
          </p>
        </Card>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<Dumbbell className="h-5 w-5" />}
            title="No workouts recorded yet"
            description="Log walking, running, cycling, weight training, swimming, yoga, or sports sessions."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingLog(null);
                  setModalOpen(true);
                }}
              >
                Log First Workout
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {logs.map((act) => (
              <Card
                key={act.documentId}
                padding="sm"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-[#F5F7FA]">
                      {act.activityType}
                    </h3>
                    <Badge
                      tone={
                        act.intensity === 'high'
                          ? 'lime'
                          : act.intensity === 'moderate'
                          ? 'info'
                          : 'neutral'
                      }
                      className="capitalize"
                    >
                      {act.intensity} intensity
                    </Badge>
                    {act.isEstimated && <Badge tone="neutral">Approx. estimate</Badge>}
                  </div>
                  <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                    <Clock className="h-3.5 w-3.5" />
                    {act.durationMinutes} min &bull; {formatShortDate(act.loggedAt)} at{' '}
                    {formatTime(act.loggedAt)}
                  </p>
                  {act.notes && <p className="mt-1 text-xs text-zinc-500">{act.notes}</p>}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-[#B8FF2E]">
                    <Flame className="h-4 w-4" />
                    {Math.round(act.caloriesBurned)} kcal
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLog(act);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-white transition cursor-pointer"
                      aria-label={`Edit ${act.activityType}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(act)}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer"
                      aria-label={`Delete ${act.activityType}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ActivityFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialLog={editingLog}
        onSaved={loadActivities}
      />
    </AppShell>
  );
}
