import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/FormControls';
import { Modal } from '../ui/Feedback';
import { activityApi } from '../../api/services';
import { extractApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { estimateActivityCalories, toLocalDateTimeInput } from '../../utils/fitness';
import type { ActivityLog, ActivityType, IntensityLevel } from '../../types';

export const ACTIVITY_TYPES: ActivityType[] = [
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
];

export function ActivityFormModal({
  open,
  onClose,
  initialLog,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialLog?: ActivityLog | null;
  onSaved: () => void;
}) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const isEdit = Boolean(initialLog);

  const [activityType, setActivityType] = useState<ActivityType>('Running');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [intensity, setIntensity] = useState<IntensityLevel>('moderate');
  const [caloriesBurned, setCaloriesBurned] = useState('');
  const [autoEstimate, setAutoEstimate] = useState(true);
  const [notes, setNotes] = useState('');
  const [loggedAt, setLoggedAt] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const weightKg = profile?.weightKg || 70;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialLog) {
      setActivityType(initialLog.activityType);
      setDurationMinutes(String(initialLog.durationMinutes));
      setIntensity(initialLog.intensity);
      setCaloriesBurned(String(initialLog.caloriesBurned));
      setAutoEstimate(initialLog.isEstimated);
      setNotes(initialLog.notes || '');
      setLoggedAt(toLocalDateTimeInput(initialLog.loggedAt));
    } else {
      setActivityType('Running');
      setDurationMinutes('30');
      setIntensity('moderate');
      setAutoEstimate(true);
      setCaloriesBurned(
        String(
          estimateActivityCalories({
            activityType: 'Running',
            durationMinutes: 30,
            intensity: 'moderate',
            weightKg,
          })
        )
      );
      setNotes('');
      setLoggedAt(toLocalDateTimeInput());
    }
  }, [open, initialLog, weightKg]);

  useEffect(() => {
    if (!open || !autoEstimate) return;
    const mins = Math.max(1, Number(durationMinutes) || 1);
    const est = estimateActivityCalories({
      activityType,
      durationMinutes: mins,
      intensity,
      weightKg,
    });
    setCaloriesBurned(String(est));
  }, [open, autoEstimate, activityType, durationMinutes, intensity, weightKg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const mins = Number(durationMinutes);
    if (!mins || mins < 1) {
      setError('Duration must be at least 1 minute.');
      return;
    }

    const payload = {
      activityType,
      durationMinutes: mins,
      intensity,
      caloriesBurned: Math.max(0, Number(caloriesBurned) || 0),
      isEstimated: autoEstimate,
      notes: notes.trim() || null,
      loggedAt: new Date(loggedAt).toISOString(),
    };

    setSaving(true);
    try {
      if (initialLog) {
        await activityApi.update(initialLog.documentId, payload);
        toast({ title: 'Activity updated', variant: 'success' });
      } else {
        await activityApi.create(payload);
        toast({
          title: 'Workout logged',
          description: `${payload.activityType} (${payload.caloriesBurned} kcal) recorded.`,
          variant: 'success',
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save activity.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Physical Activity' : 'Log Physical Activity'}
      subtitle="Track workouts and approximate energy expenditure."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Activity Type"
            value={activityType}
            onChange={(e) => setActivityType(e.target.value as ActivityType)}
            options={ACTIVITY_TYPES.map((a) => ({ value: a, label: a }))}
          />
          <Select
            label="Intensity"
            value={intensity}
            onChange={(e) => setIntensity(e.target.value as IntensityLevel)}
            options={[
              { value: 'low', label: 'Low Intensity' },
              { value: 'moderate', label: 'Moderate Intensity' },
              { value: 'high', label: 'High Intensity' },
            ]}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Duration"
            type="number"
            min={1}
            max={1440}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            required
            rightElement="min"
          />
          <Input
            label="Calories Burned"
            type="number"
            min={0}
            value={caloriesBurned}
            onChange={(e) => {
              setAutoEstimate(false);
              setCaloriesBurned(e.target.value);
            }}
            required
            rightElement="kcal"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0D1015] px-3.5 py-2.5 text-xs">
          <span className="text-zinc-400">
            {autoEstimate
              ? `Approximate MET estimate using ${weightKg} kg body weight.`
              : 'Manual calorie override enabled.'}
          </span>
          <button
            type="button"
            onClick={() => setAutoEstimate(true)}
            className="inline-flex items-center gap-1 font-medium text-[#B8FF2E] hover:underline cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Recalculate estimate
          </button>
        </div>

        <Input
          label="Date & Time"
          type="datetime-local"
          value={loggedAt}
          onChange={(e) => setLoggedAt(e.target.value)}
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">Notes (optional)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Distance, sets/reps, or how you felt..."
            className="w-full rounded-xl border border-white/10 bg-[#0E1116] px-3.5 py-2 text-sm text-[#F5F7FA] placeholder:text-zinc-500 focus:border-[#B8FF2E]/70 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save Changes' : 'Log Workout'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
