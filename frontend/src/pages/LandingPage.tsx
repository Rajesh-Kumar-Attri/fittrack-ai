import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Flame,
  LineChart,
  ShieldCheck,
  Sparkles,
  Utensils,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from '../components/layout/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Camera,
    title: 'Gemini Vision Food Scanner',
    description:
      'Snap or upload a meal photo. Google Gemini identifies multi-item plates, estimates portions and macros, and lets you review before saving.',
  },
  {
    icon: Flame,
    title: 'Adaptive Calorie Budgeting',
    description:
      'Mifflin-St Jeor BMR & TDEE engine computes personalized daily calorie and macro targets tailored to weight loss, maintenance, or muscle gain.',
  },
  {
    icon: Activity,
    title: 'MET-Based Activity Tracking',
    description:
      'Log running, cycling, weight training, yoga, and more with weight-calibrated approximate calorie burn estimates and intensity controls.',
  },
  {
    icon: LineChart,
    title: 'Real-Time Progress Analytics',
    description:
      'Inspect 7-day and 30-day calorie balance trends, macro distribution, workout frequency, and weight progression from live database records.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Calibrate your targets',
    detail:
      'Complete a 60-second biometric onboarding to set your BMR, activity multiplier, and daily macro targets.',
  },
  {
    step: '02',
    title: 'Scan meals or log manually',
    detail:
      'Upload a food photo for structured Gemini AI analysis or enter custom meals and workouts in seconds.',
  },
  {
    step: '03',
    title: 'Review trends & iterate',
    detail:
      'Track net calories, workout adherence, and weight progression on interactive dashboards.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#0A0C0F] text-[#F5F7FA]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0C0F]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" icon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/signin">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-grid-subtle">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-[#B8FF2E]/10 blur-[140px]" />

        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center lg:px-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B8FF2E]/30 bg-[#B8FF2E]/10 px-3 py-1 text-xs font-medium text-[#B8FF2E]">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Google Gemini Vision + Strapi + PostgreSQL
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-5xl lg:text-6xl leading-[1.06]">
              Precision nutrition &amp; fitness intelligence,{' '}
              <span className="text-[#B8FF2E]">built for clarity.</span>
            </h1>

            <p className="max-w-xl text-base text-zinc-400 sm:text-lg leading-relaxed">
              FitTrack AI combines structured AI meal scanning, biometric calorie budgeting, and
              MET-calibrated activity analytics in a distraction-free SaaS workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to={isAuthenticated ? '/dashboard' : '/signup'}>
                <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                  {isAuthenticated ? 'Go to Dashboard' : 'Start Free Workspace'}
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="outline" size="lg">
                  How It Works
                </Button>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#B8FF2E]" />
                Server-side AI &amp; JWT ownership
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#B8FF2E]" />
                Editable AI estimates before saving
              </span>
            </div>
          </div>

          {/* Product Preview Card */}
          <div className="lg:col-span-5">
            <Card variant="elevated" className="relative overflow-hidden border-white/15">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B8FF2E]" />
                  <span className="font-mono text-xs text-zinc-300">LIVE WORKSPACE PREVIEW</span>
                </div>
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                  Gemini JSON
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1015] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-zinc-400">AI Food Detection</p>
                      <p className="mt-0.5 font-display text-sm font-semibold text-[#F5F7FA]">
                        Grilled Salmon Quinoa Bowl
                      </p>
                    </div>
                    <span className="rounded-full bg-[#B8FF2E]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#B8FF2E]">
                      ~610 kcal
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-white/[0.04] p-2">
                      <p className="text-[10px] uppercase text-zinc-500">Protein</p>
                      <p className="font-mono text-sm font-semibold text-[#F5F7FA]">42g</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] p-2">
                      <p className="text-[10px] uppercase text-zinc-500">Carbs</p>
                      <p className="font-mono text-sm font-semibold text-[#F5F7FA]">48g</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] p-2">
                      <p className="text-[10px] uppercase text-zinc-500">Fat</p>
                      <p className="font-mono text-sm font-semibold text-[#F5F7FA]">24g</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F5F7FA] p-4 text-[#0A0C0F]">
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                      <span>Remaining</span>
                      <Utensils className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums">1,140</p>
                    <p className="text-[11px] text-zinc-600">of 2,200 kcal target</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-[#0D1015] p-4">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Active Burn</span>
                      <Activity className="h-3.5 w-3.5 text-[#B8FF2E]" />
                    </div>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#B8FF2E]">
                      385
                    </p>
                    <p className="text-[11px] text-zinc-400">45m Running (High)</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#B8FF2E]">Capabilities</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Everything you need to track intake, expenditure, and trends.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="hover:border-white/20 transition-all">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B8FF2E]/12 text-[#B8FF2E]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F7FA]">{f.title}</h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{f.description}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-white/[0.08] bg-[#0D1015]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#B8FF2E]">Workflow</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F7FA]">
              From photo to verified log in three steps.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <Card key={s.step} variant="dark">
                <span className="font-mono text-xs font-bold text-[#B8FF2E]">{s.step}</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#F5F7FA]">{s.title}</h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{s.detail}</p>
              </Card>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#B8FF2E]/25 bg-[#12171D] p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h3 className="font-display text-xl font-bold text-[#F5F7FA]">
                Ready to build healthier daily consistency?
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                Create your account and calculate your personalized nutrition targets in under a minute.
              </p>
            </div>
            <Link to={isAuthenticated ? '/dashboard' : '/signup'}>
              <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo to="/" />
          <p>
            FitTrack AI &bull; Full-Stack React, Strapi, PostgreSQL &amp; Google Gemini Vision
          </p>
        </div>
      </footer>
    </div>
  );
}
