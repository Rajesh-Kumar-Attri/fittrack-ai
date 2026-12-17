import React, { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/FormControls';
import { Modal } from '../ui/Feedback';
import { foodApi } from '../../api/services';
import { extractApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { toLocalDateTimeInput } from '../../utils/fitness';
import type { FoodLog, MealCategory } from '../../types';

const MEAL_CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export function MealFormModal({
  open,
  onClose,
  initialLog,
  defaultDate,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialLog?: FoodLog | null;
  defaultDate?: string;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const isEdit = Boolean(initialLog);

  const [foodName, setFoodName] = useState('');
  const [servingSize, setServingSize] = useState('1 serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('0');
  const [mealCategory, setMealCategory] = useState<MealCategory>('Lunch');
  const [loggedAt, setLoggedAt] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialLog) {
      setFoodName(initialLog.foodName);
      setServingSize(initialLog.servingSize);
      setCalories(String(initialLog.calories));
      setProtein(String(initialLog.protein));
      setCarbs(String(initialLog.carbs));
      setFat(String(initialLog.fat));
      setFiber(String(initialLog.fiber ?? 0));
      setMealCategory(initialLog.mealCategory);
      setLoggedAt(toLocalDateTimeInput(initialLog.loggedAt));
    } else {
      setFoodName('');
      setServingSize('1 serving');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
      setFiber('0');
      setMealCategory('Lunch');
      if (defaultDate) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        setLoggedAt(`${defaultDate}T${hh}:${mm}`);
      } else {
        setLoggedAt(toLocalDateTimeInput());
      }
    }
  }, [open, initialLog, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!foodName.trim()) {
      setError('Food name is required.');
      return;
    }

    const payload = {
      foodName: foodName.trim(),
      servingSize: servingSize.trim() || '1 serving',
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fat: Math.max(0, Number(fat) || 0),
      fiber: Math.max(0, Number(fiber) || 0),
      mealCategory,
      loggedAt: new Date(loggedAt).toISOString(),
      source: initialLog?.source || ('manual' as const),
    };

    setSaving(true);
    try {
      if (initialLog) {
        await foodApi.update(initialLog.documentId, payload);
        toast({ title: 'Meal updated', variant: 'success' });
      } else {
        await foodApi.create(payload);
        toast({ title: 'Meal logged', description: `${payload.foodName} added.`, variant: 'success' });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save meal log.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Meal Log' : 'Log Meal'}
      subtitle="Record calories and macronutrients for your daily nutrition budget."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <Input
          label="Food Name"
          placeholder="e.g., Chicken Breast & Brown Rice"
          value={foodName}
          onChange={(e) => setFoodName(e.target.value)}
          required
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Serving Size"
            placeholder="e.g., 1 bowl (320g)"
            value={servingSize}
            onChange={(e) => setServingSize(e.target.value)}
            required
          />
          <Select
            label="Meal Category"
            value={mealCategory}
            onChange={(e) => setMealCategory(e.target.value as MealCategory)}
            options={MEAL_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Input
            label="Calories"
            type="number"
            min={0}
            step="1"
            placeholder="450"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            required
            rightElement="kcal"
          />
          <Input
            label="Protein"
            type="number"
            min={0}
            step="0.1"
            placeholder="35"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            required
            rightElement="g"
          />
          <Input
            label="Carbs"
            type="number"
            min={0}
            step="0.1"
            placeholder="45"
            value={carbs}
            onChange={(e) => setCarbs(e.target.value)}
            required
            rightElement="g"
          />
          <Input
            label="Fat"
            type="number"
            min={0}
            step="0.1"
            placeholder="12"
            value={fat}
            onChange={(e) => setFat(e.target.value)}
            required
            rightElement="g"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Fiber (optional)"
            type="number"
            min={0}
            step="0.1"
            value={fiber}
            onChange={(e) => setFiber(e.target.value)}
            rightElement="g"
          />
          <Input
            label="Date & Time"
            type="datetime-local"
            value={loggedAt}
            onChange={(e) => setLoggedAt(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save Changes' : 'Save Meal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
