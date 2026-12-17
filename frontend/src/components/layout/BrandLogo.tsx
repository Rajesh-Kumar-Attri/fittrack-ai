import { Link } from 'react-router-dom';

export function BrandLogo({
  to = '/',
  compact = false,
}: {
  to?: string;
  compact?: boolean;
}) {
  const content = (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#B8FF2E] text-[#0A0C0F] shadow-[0_0_24px_rgba(184,255,46,0.28)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h3.5l2.5-6 4 12 2.8-6H21" />
        </svg>
      </div>
      {!compact && (
        <div className="flex items-baseline gap-1">
          <span className="font-display text-lg font-bold tracking-tight text-[#F5F7FA]">
            FitTrack
          </span>
          <span className="rounded-md bg-[#B8FF2E]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#B8FF2E]">
            AI
          </span>
        </div>
      )}
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
}
