import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Info,
  Sparkles,
  Upload,
  X,
  Utensils,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/FormControls';
import { Badge } from '../components/ui/Feedback';
import { foodApi, nutritionAiApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { toLocalDateTimeInput } from '../utils/fitness';
import type { AiFoodAnalysis, MealCategory } from '../types';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_BYTES = 5 * 1024 * 1024;

export function AiFoodScannerPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    provider: string;
    model: string;
  } | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mealHint, setMealHint] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<AiFoodAnalysis | null>(null);

  // Editable confirmation state (user must review and save explicitly)
  const [foodName, setFoodName] = useState('');
  const [servingSize, setServingSize] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [mealCategory, setMealCategory] = useState<MealCategory>('Lunch');
  const [loggedAt, setLoggedAt] = useState(toLocalDateTimeInput());

  useEffect(() => {
    nutritionAiApi
      .status()
      .then((res) => setAiStatus(res))
      .catch(() => setAiStatus(null));
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    setError('');

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setError('Unsupported file format. Please select a JPEG, PNG, WEBP, or HEIC image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image exceeds the 5 MB upload limit. Please select a smaller photo.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAnalysis(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select or capture a food image first.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const result = await nutritionAiApi.analyzeFood(selectedFile, mealHint);
      setAnalysis(result);
      setFoodName(result.summaryName);
      setServingSize(result.estimatedServingSize);
      setCalories(String(result.totalCalories));
      setProtein(String(result.proteinGrams));
      setCarbs(String(result.carbsGrams));
      setFat(String(result.fatGrams));
      setFiber(String(result.fiberGrams));
      setLoggedAt(toLocalDateTimeInput());
    } catch (err) {
      setError(extractApiError(err, 'Failed to analyze food image.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysis) return;
    setSaving(true);
    setError('');
    try {
      await foodApi.create({
        foodName: foodName.trim() || analysis.summaryName,
        servingSize: servingSize.trim() || analysis.estimatedServingSize,
        calories: Math.max(0, Number(calories) || 0),
        protein: Math.max(0, Number(protein) || 0),
        carbs: Math.max(0, Number(carbs) || 0),
        fat: Math.max(0, Number(fat) || 0),
        fiber: Math.max(0, Number(fiber) || 0),
        mealCategory,
        loggedAt: new Date(loggedAt).toISOString(),
        source: 'ai_scanner',
        aiConfidence: `${analysis.confidenceLevel} (${Math.round(analysis.confidenceScore * 100)}%)`,
        aiNotes: analysis.uncertaintyNotes,
        imageUrl: analysis.imageUrl || null,
        detectedItems: analysis.detectedItems,
      });

      toast({
        title: 'AI meal log saved',
        description: `${foodName} added to your daily nutrition log.`,
        variant: 'success',
      });
      navigate('/food');
    } catch (err) {
      setError(extractApiError(err, 'Failed to save analyzed meal.'));
    } finally {
      setSaving(false);
    }
  };

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setAnalysis(null);
    setError('');
  };

  return (
    <AppShell
      title="AI Food Scanner"
      subtitle="Upload a meal photo for structured Google Gemini nutritional estimation."
      actions={
        <Link to="/food">
          <Button variant="secondary" icon={<Utensils className="h-4 w-4" />}>
            Manual Food Log
          </Button>
        </Link>
      }
    >
      <div className="space-y-5">
        {aiStatus && !aiStatus.configured && (
          <Card className="border-amber-500/35 bg-amber-500/10">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div className="space-y-1 text-xs text-amber-100">
                <p className="font-semibold text-sm">
                  Server Gemini API key is not configured yet
                </p>
                <p className="text-amber-200/80 leading-relaxed">
                  Set <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">GEMINI_API_KEY</code> in{' '}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">backend/.env</code> and
                  restart the Strapi server to run live AI image analysis. You can still log meals
                  manually anytime.
                </p>
              </div>
            </div>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Upload & Capture Panel */}
          <Card className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                1. Upload Meal Photo
              </h2>
              {aiStatus?.configured && (
                <Badge tone="lime">
                  <Sparkles className="h-3 w-3" />
                  {aiStatus.model}
                </Badge>
              )}
            </div>

            {!previewUrl ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/15 bg-[#0D1015] px-6 py-12 text-center hover:border-[#B8FF2E]/60 transition cursor-pointer"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#B8FF2E]/15 text-[#B8FF2E]">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="mt-4 text-sm font-medium text-[#F5F7FA]">
                  Drop a food image here or click to browse
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  JPEG, PNG, WEBP, or HEIC up to 5 MB
                </p>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1015]">
                <img
                  src={previewUrl}
                  alt="Selected meal preview"
                  className="max-h-72 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearSelection}
                  className="absolute top-3 right-3 rounded-full bg-black/75 p-1.5 text-zinc-200 hover:bg-black cursor-pointer"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            <Input
              label="Optional Dish Context (improves accuracy)"
              placeholder="e.g., Homemade oat milk latte, or grilled paneer bowl"
              value={mealHint}
              onChange={(e) => setMealHint(e.target.value)}
            />

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                icon={<Camera className="h-4 w-4" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {previewUrl ? 'Change Photo' : 'Choose / Capture'}
              </Button>
              <Button
                type="button"
                className="flex-1"
                loading={analyzing}
                disabled={!selectedFile}
                icon={<Sparkles className="h-4 w-4" />}
                onClick={handleAnalyze}
              >
                {analyzing ? 'Analyzing...' : 'Analyze with AI'}
              </Button>
            </div>
          </Card>

          {/* Right: Structured AI Review & Edit Panel */}
          <Card className="lg:col-span-7">
            <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
              2. Review &amp; Confirm Estimate
            </h2>

            {!analysis ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0D1015]/60 px-6 py-14 text-center">
                <Sparkles className="h-8 w-8 text-zinc-500" />
                <p className="mt-3 text-sm font-medium text-zinc-300">
                  {analyzing
                    ? 'Gemini is identifying ingredients and estimating nutrition...'
                    : 'Upload and analyze a meal photo to inspect structured macros.'}
                </p>
                <p className="mt-1 max-w-md text-xs text-zinc-500">
                  Nothing is saved automatically. You always review and edit calories, serving size,
                  and macros before confirming.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmSave} className="mt-4 space-y-5 animate-fade-up">
                {!analysis.isFoodImage && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      The AI model did not clearly recognize food in this image. Please try a clearer
                      photo or enter the nutritional values manually below.
                    </span>
                  </div>
                )}

                {/* Confidence & Disclaimer */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0D1015] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">Confidence:</span>
                    <Badge
                      tone={
                        analysis.confidenceLevel === 'high'
                          ? 'lime'
                          : analysis.confidenceLevel === 'medium'
                          ? 'warning'
                          : 'danger'
                      }
                      className="capitalize"
                    >
                      {analysis.confidenceLevel} ({Math.round(analysis.confidenceScore * 100)}%)
                    </Badge>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500">
                    Fiber {analysis.fiberGrams}g &bull; Sugar {analysis.sugarGrams}g &bull; Sodium{' '}
                    {analysis.sodiumMg}mg
                  </span>
                </div>

                {/* Uncertainty & Medical Disclaimer */}
                <div className="space-y-2 rounded-xl border border-sky-500/25 bg-sky-500/[0.06] p-3.5 text-xs text-zinc-300">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <div className="space-y-1">
                      <p>
                        <strong className="text-[#F5F7FA]">Uncertainty notes:</strong>{' '}
                        {analysis.uncertaintyNotes}
                      </p>
                      <p className="text-zinc-400">{analysis.disclaimer}</p>
                    </div>
                  </div>
                </div>

                {/* Detected Items Breakdown */}
                {analysis.detectedItems.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Detected Items ({analysis.detectedItems.length})
                    </p>
                    <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0D1015]">
                      {analysis.detectedItems.map((item, idx) => (
                        <div
                          key={`${item.name}-${idx}`}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#F5F7FA]">{item.name}</p>
                            <p className="text-zinc-500">{item.estimatedPortion}</p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="font-semibold text-[#B8FF2E]">{item.calories} kcal</p>
                            <p className="text-[11px] text-zinc-400">
                              P {item.proteinGrams}g &bull; C {item.carbsGrams}g &bull; F{' '}
                              {item.fatGrams}g
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Editable Fields Before Saving */}
                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Editable Log Values (Required Confirmation)
                  </p>

                  <Input
                    label="Meal Name"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    required
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Serving Size"
                      value={servingSize}
                      onChange={(e) => setServingSize(e.target.value)}
                      required
                    />
                    <Select
                      label="Meal Category"
                      value={mealCategory}
                      onChange={(e) => setMealCategory(e.target.value as MealCategory)}
                      options={[
                        { value: 'Breakfast', label: 'Breakfast' },
                        { value: 'Lunch', label: 'Lunch' },
                        { value: 'Dinner', label: 'Dinner' },
                        { value: 'Snacks', label: 'Snacks' },
                      ]}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Input
                      label="Calories"
                      type="number"
                      min={0}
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
                      value={fat}
                      onChange={(e) => setFat(e.target.value)}
                      required
                      rightElement="g"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Fiber"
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
                </div>

                <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                  <Button type="button" variant="ghost" onClick={clearSelection}>
                    Discard
                  </Button>
                  <Button
                    type="submit"
                    loading={saving}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Confirm &amp; Save Meal
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
