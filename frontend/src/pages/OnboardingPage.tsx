import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Sparkles, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../components/layout/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/FormControls';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { profileApi } from '../api/services';
import { extractApiError } from '../api/client';
import {
  ACTIVITY_LEVEL_LABELS,
  GOAL_LABELS,
  calculateNutritionPreview,
} from '../utils/fitness';
import type { ActivityLevel, FitnessGoalType, Gender } from '../types';

export function OnboardingPage() {
  const { user, setProfileState } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.username || '');
  const [age, setAge] = useState('22');
  const [gender, setGender] = useState<Gender>('prefer_not_to_say');
  const [heightCm, setHeightCm] = useState('172');
  const [weightKg, setWeightKg] = useState('72');
  const [targetWeightKg, setTargetWeightKg] = useState('68');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType>('lose_weight');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderately_active');
  const [weeklyWorkoutTarget, setWeeklyWorkoutTarget] = useState('4');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => {
    const a = Math.min(120, Math.max(13, Number(age) || 22));
    const h = Math.min(260, Math.max(80, Number(heightCm) || 170));
    const w = Math.min(350, Math.max(25, Number(weightKg) || 70));
    return calculateNutritionPreview({
      age: a,
      gender,
      heightCm: h,
      weightKg: w,
      fitnessGoal,
      activityLevel,
    });
  }, [age, gender, heightCm, weightKg, fitnessGoal, activityLevel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setSaving(true);
    try {
      const saved = await profileApi.upsertMe({
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        targetWeightKg: Number(targetWeightKg),
        fitnessGoal,
        activityLevel,
        weeklyWorkoutTarget: Number(weeklyWorkoutTarget) || 4,
        recalculateTargets: true,
      });
      setProfileState(saved);
      toast({
        title: 'Targets calibrated',
        description: `Daily target set to ${saved.dailyCalorieTarget.toLocaleString()} kcal.`,
        variant: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Failed to save onboarding profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0C0F] bg-grid-subtle px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <BrandLogo to="/" />
          <span className="font-mono text-xs text-zinc-400">
            STEP 1 OF 1 &bull; PERSONALIZED METABOLIC CALIBRATION
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card variant="elevated" className="lg:col-span-7">
            <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">
              Tell us about your baseline
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              We use the Mifflin-St Jeor equation to estimate your daily energy needs. You can edit
              everything anytime in Profile &amp; Settings.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Age"
                  type="number"
                  min={13}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                  rightElement="yrs"
                />
                <Select
                  label="Gender (optional)"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  options={[
                    { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Height"
                  type="number"
                  step="0.5"
                  min={80}
                  max={260}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  required
                  rightElement="cm"
                />
                <Input
                  label="Current Weight"
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                  rightElement="kg"
                />
                <Input
                  label="Target Weight"
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  required
                  rightElement="kg"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Fitness Goal"
                  value={fitnessGoal}
                  onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalType)}
                  options={Object.entries(GOAL_LABELS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
                <Select
                  label="Activity Level"
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                  options={Object.entries(ACTIVITY_LEVEL_LABELS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
              </div>

              <Input
                label="Weekly Workout Target"
                type="number"
                min={1}
                max={14}
                value={weeklyWorkoutTarget}
                onChange={(e) => setWeeklyWorkoutTarget(e.target.value)}
                rightElement="sessions/wk"
              />

              <Button
                type="submit"
                size="lg"
                className="w-full mt-2"
                loading={saving}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Save Targets &amp; Enter Dashboard
              </Button>
            </form>
          </Card>

          {/* Live Calorie Calculation Preview */}
          <div className="lg:col-span-5 space-y-4">
            <Card variant="light" className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0C0F] px-3 py-1 text-xs font-semibold text-[#B8FF2E]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Estimated Daily Plan
                </span>
                <Flame className="h-5 w-5 text-zinc-700" />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                  Daily Calorie Target
                </p>
                <p className="mt-1 font-mono text-4xl font-extrabold tabular-nums text-[#0A0C0F]">
                  {preview.dailyCalorieTarget.toLocaleString()}{' '}
                  <span className="text-lg font-semibold text-zinc-600">kcal</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-black/10 pt-4 text-xs">
                <div>
                  <p className="text-zinc-600">Estimated BMR</p>
                  <p className="font-mono text-base font-bold text-[#0A0C0F]">
                    {preview.bmr.toLocaleString()} kcal
                  </p>
                </div>
                <div>
                  <p className="text-zinc-600">Maintenance (TDEE)</p>
                  <p className="font-mono text-base font-bold text-[#0A0C0F]">
                    {preview.tdee.toLocaleString()} kcal
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-black/10 pt-4">
                <p className="text-xs font-semibold text-zinc-700">Suggested Macro Targets</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-black/[0.06] p-2.5">
                    <p className="text-[11px] text-zinc-600">Protein</p>
                    <p className="font-mono text-sm font-bold text-[#0A0C0F]">
                      {preview.proteinTargetG}g
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/[0.06] p-2.5">
                    <p className="text-[11px] text-zinc-600">Carbs</p>
                    <p className="font-mono text-sm font-bold text-[#0A0C0F]">
                      {preview.carbsTargetG}g
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/[0.06] p-2.5">
                    <p className="text-[11px] text-zinc-600">Fat</p>
                    <p className="font-mono text-sm font-bold text-[#0A0C0F]">
                      {preview.fatTargetG}g
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <Card variant="dark">
              <p className="text-xs text-zinc-400 leading-relaxed">
                <strong className="text-zinc-200">Note:</strong> Estimated targets are derived from
                standard nutrition formulas (Mifflin-St Jeor) for general wellness planning and are
                not medical advice.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
