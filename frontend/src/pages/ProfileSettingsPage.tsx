import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, RefreshCw, Save, Trash2, User } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/FormControls';
import { Badge } from '../components/ui/Feedback';
import { goalApi, profileApi, weightApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ACTIVITY_LEVEL_LABELS,
  GOAL_LABELS,
  calculateNutritionPreview,
  formatShortDate,
} from '../utils/fitness';
import type { ActivityLevel, FitnessGoalType, Gender, WeightEntry } from '../types';

export function ProfileSettingsPage() {
  const { user, profile, setProfileState, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [age, setAge] = useState(String(profile?.age || 22));
  const [gender, setGender] = useState<Gender>(profile?.gender || 'prefer_not_to_say');
  const [heightCm, setHeightCm] = useState(String(profile?.heightCm || 170));
  const [weightKg, setWeightKg] = useState(String(profile?.weightKg || 70));
  const [targetWeightKg, setTargetWeightKg] = useState(String(profile?.targetWeightKg || 68));
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType>(
    profile?.fitnessGoal || 'maintain_weight'
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel || 'moderately_active'
  );
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState(
    String(profile?.dailyCalorieTarget || 2000)
  );
  const [proteinTargetG, setProteinTargetG] = useState(String(profile?.proteinTargetG || 140));
  const [carbsTargetG, setCarbsTargetG] = useState(String(profile?.carbsTargetG || 220));
  const [fatTargetG, setFatTargetG] = useState(String(profile?.fatTargetG || 65));
  const [weeklyWorkoutTarget, setWeeklyWorkoutTarget] = useState('4');
  const [saving, setSaving] = useState(false);

  const [weights, setWeights] = useState<WeightEntry[]>([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setAge(String(profile.age));
      setGender(profile.gender);
      setHeightCm(String(profile.heightCm));
      setWeightKg(String(profile.weightKg));
      setTargetWeightKg(String(profile.targetWeightKg));
      setFitnessGoal(profile.fitnessGoal);
      setActivityLevel(profile.activityLevel);
      setDailyCalorieTarget(String(profile.dailyCalorieTarget));
      setProteinTargetG(String(profile.proteinTargetG));
      setCarbsTargetG(String(profile.carbsTargetG));
      setFatTargetG(String(profile.fatTargetG));
    }
  }, [profile]);

  useEffect(() => {
    goalApi
      .getActive()
      .then((g) => {
        if (g?.weeklyWorkoutTarget) setWeeklyWorkoutTarget(String(g.weeklyWorkoutTarget));
      })
      .catch(() => {});
    weightApi
      .list(15)
      .then(setWeights)
      .catch(() => {});
  }, []);

  const handleRecalculatePreview = () => {
    const calc = calculateNutritionPreview({
      age: Number(age) || 22,
      gender,
      heightCm: Number(heightCm) || 170,
      weightKg: Number(weightKg) || 70,
      fitnessGoal,
      activityLevel,
    });
    setDailyCalorieTarget(String(calc.dailyCalorieTarget));
    setProteinTargetG(String(calc.proteinTargetG));
    setCarbsTargetG(String(calc.carbsTargetG));
    setFatTargetG(String(calc.fatTargetG));
    toast({
      title: 'Targets recalculated',
      description: `Updated preview to ${calc.dailyCalorieTarget} kcal/day. Click Save Profile to apply.`,
      variant: 'info',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await profileApi.upsertMe({
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        targetWeightKg: Number(targetWeightKg),
        fitnessGoal,
        activityLevel,
        dailyCalorieTarget: Number(dailyCalorieTarget),
        proteinTargetG: Number(proteinTargetG),
        carbsTargetG: Number(carbsTargetG),
        fatTargetG: Number(fatTargetG),
        weeklyWorkoutTarget: Number(weeklyWorkoutTarget) || 4,
        recalculateTargets: false,
      });
      setProfileState(updated);
      const latestWeights = await weightApi.list(15);
      setWeights(latestWeights);
      toast({ title: 'Profile updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: extractApiError(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWeight = async (documentId: string) => {
    try {
      await weightApi.remove(documentId);
      setWeights((prev) => prev.filter((w) => w.documentId !== documentId));
      toast({ title: 'Weight entry deleted', variant: 'info' });
    } catch (err) {
      toast({ title: 'Delete failed', description: extractApiError(err), variant: 'error' });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/signin');
  };

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your biometrics, fitness goals, calorie targets, and account."
      actions={
        <Button variant="danger" icon={<LogOut className="h-4 w-4" />} onClick={handleLogout}>
          Sign Out
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Profile & Goals Form */}
        <Card className="lg:col-span-8">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F7FA]">
                  Biometrics &amp; Fitness Targets
                </h2>
                <p className="text-xs text-zinc-400">
                  Changes to weight automatically record a new Weight History data point.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={handleRecalculatePreview}
              >
                Recalculate Formula
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Select
                label="Gender"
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

            <div className="grid gap-4 sm:grid-cols-4">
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
              <Input
                label="Height"
                type="number"
                step="0.5"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
                rightElement="cm"
              />
              <Input
                label="Current Weight"
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
                rightElement="kg"
              />
              <Input
                label="Target Weight"
                type="number"
                step="0.1"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                required
                rightElement="kg"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Fitness Goal"
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalType)}
                options={Object.entries(GOAL_LABELS).map(([value, label]) => ({ value, label }))}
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
              <Input
                label="Workouts / Week"
                type="number"
                min={1}
                max={14}
                value={weeklyWorkoutTarget}
                onChange={(e) => setWeeklyWorkoutTarget(e.target.value)}
                rightElement="days"
              />
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Daily Nutrition Targets
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Input
                  label="Calories"
                  type="number"
                  min={1000}
                  max={8000}
                  value={dailyCalorieTarget}
                  onChange={(e) => setDailyCalorieTarget(e.target.value)}
                  required
                  rightElement="kcal"
                />
                <Input
                  label="Protein"
                  type="number"
                  min={20}
                  max={600}
                  value={proteinTargetG}
                  onChange={(e) => setProteinTargetG(e.target.value)}
                  required
                  rightElement="g"
                />
                <Input
                  label="Carbs"
                  type="number"
                  min={20}
                  max={1000}
                  value={carbsTargetG}
                  onChange={(e) => setCarbsTargetG(e.target.value)}
                  required
                  rightElement="g"
                />
                <Input
                  label="Fat"
                  type="number"
                  min={15}
                  max={400}
                  value={fatTargetG}
                  onChange={(e) => setFatTargetG(e.target.value)}
                  required
                  rightElement="g"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>
                Save Profile &amp; Targets
              </Button>
            </div>
          </form>
        </Card>

        {/* Right Column: Account Info & Weight History */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B8FF2E]/15 text-[#B8FF2E]">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[#F5F7FA]">
                  @{user?.username}
                </p>
                <p className="truncate text-xs text-zinc-400">{user?.email}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="lime">JWT Authenticated</Badge>
              <Badge tone="neutral">Owner-Isolated Data</Badge>
            </div>
          </Card>

          <Card>
            <h3 className="font-display text-sm font-semibold text-[#F5F7FA]">
              Recent Weight History
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">Latest measurements</p>

            {weights.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-400">No weight records logged yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {weights.map((w) => (
                  <div
                    key={w.documentId}
                    className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D1015] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#F5F7FA]">{w.weightKg} kg</p>
                      <p className="text-[11px] text-zinc-500">
                        {formatShortDate(w.recordedAt)}
                        {w.note ? ` • ${w.note}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteWeight(w.documentId)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer"
                      aria-label="Delete weight entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
