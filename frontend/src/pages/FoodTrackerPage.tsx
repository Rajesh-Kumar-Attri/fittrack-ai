import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Pencil, Plus, Sparkles, Trash2, Utensils } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge, EmptyState, Skeleton } from '../components/ui/Feedback';
import { MealFormModal } from '../components/food/MealFormModal';
import { foodApi } from '../api/services';
import { extractApiError, resolveMediaUrl } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatTime, toLocalDateString } from '../utils/fitness';
import type { FoodLog, MealCategory } from '../types';

const CATEGORIES: Array<'All' | MealCategory> = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export function FoodTrackerPage() {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(toLocalDateString());
  const [categoryFilter, setCategoryFilter] = useState<'All' | MealCategory>('All');
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<FoodLog | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const items = await foodApi.list({ date: selectedDate, pageSize: 100 });
      setLogs(items);
    } catch (err) {
      toast({
        title: 'Failed to load meals',
        description: extractApiError(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, toast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(
    () =>
      categoryFilter === 'All'
        ? logs
        : logs.filter((item) => item.mealCategory === categoryFilter),
    [logs, categoryFilter]
  );

  const totals = useMemo(
    () =>
      filteredLogs.reduce(
        (acc, item) => ({
          calories: acc.calories + Number(item.calories || 0),
          protein: acc.protein + Number(item.protein || 0),
          carbs: acc.carbs + Number(item.carbs || 0),
          fat: acc.fat + Number(item.fat || 0),
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [filteredLogs]
  );

  const handleDelete = async (log: FoodLog) => {
    try {
      await foodApi.remove(log.documentId);
      setLogs((prev) => prev.filter((item) => item.documentId !== log.documentId));
      toast({ title: 'Meal deleted', description: log.foodName, variant: 'info' });
    } catch (err) {
      toast({ title: 'Delete failed', description: extractApiError(err), variant: 'error' });
    }
  };

  return (
    <AppShell
      title="Food Log"
      subtitle="Track daily meals, macros, and AI-scanned nutritional estimates."
      actions={
        <>
          <Link to="/scanner">
            <Button variant="secondary" icon={<Camera className="h-4 w-4 text-[#B8FF2E]" />}>
              AI Food Scanner
            </Button>
          </Link>
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingLog(null);
              setModalOpen(true);
            }}
          >
            Add Meal
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Controls & Daily Summary */}
        <Card className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0E1116] px-3 py-2 text-sm text-[#F5F7FA] focus:border-[#B8FF2E]/70 focus:outline-none"
            />
            <Button variant="ghost" size="sm" onClick={() => setSelectedDate(toLocalDateString())}>
              Today
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
            <span className="rounded-lg bg-white/[0.05] px-3 py-1.5 text-[#F5F7FA]">
              {Math.round(totals.calories).toLocaleString()} kcal
            </span>
            <span className="text-zinc-300">P: {Math.round(totals.protein)}g</span>
            <span className="text-zinc-300">C: {Math.round(totals.carbs)}g</span>
            <span className="text-zinc-300">F: {Math.round(totals.fat)}g</span>
          </div>
        </Card>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#B8FF2E] text-[#0A0C0F]'
                  : 'border border-white/10 bg-[#12151A] text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Food Log Entries */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={<Utensils className="h-5 w-5" />}
            title="No meals found for this day"
            description="Add a meal manually or use the Gemini AI Food Scanner to analyze a dish photo."
            action={
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingLog(null);
                    setModalOpen(true);
                  }}
                >
                  Log Meal Manually
                </Button>
                <Link to="/scanner">
                  <Button size="sm" variant="outline">
                    Scan Meal Photo
                  </Button>
                </Link>
              </div>
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => {
              const imgSrc = resolveMediaUrl(log.imageUrl);
              return (
                <Card
                  key={log.documentId}
                  padding="sm"
                  className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={log.foodName}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover border border-white/10"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-display text-base font-semibold text-[#F5F7FA]">
                          {log.foodName}
                        </h3>
                        <Badge tone="neutral">{log.mealCategory}</Badge>
                        {log.source === 'ai_scanner' && (
                          <Badge tone="lime">
                            <Sparkles className="h-3 w-3" />
                            AI Estimate
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {log.servingSize} &bull; {formatTime(log.loggedAt)}
                      </p>
                      {log.aiNotes && (
                        <p className="mt-1.5 text-[11px] text-zinc-500 line-clamp-2">
                          {log.aiNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-lg font-bold tabular-nums text-[#F5F7FA]">
                        {Math.round(log.calories)} <span className="text-xs font-normal text-zinc-400">kcal</span>
                      </p>
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        P {log.protein}g &bull; C {log.carbs}g &bull; F {log.fat}g
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLog(log);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-white transition cursor-pointer"
                        aria-label={`Edit ${log.foodName}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(log)}
                        className="rounded-lg p-2 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer"
                        aria-label={`Delete ${log.foodName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <MealFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialLog={editingLog}
        defaultDate={selectedDate}
        onSaved={loadLogs}
      />
    </AppShell>
  );
}
