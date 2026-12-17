export function CalorieRing({
  consumed,
  target,
  burned = 0,
}: {
  consumed: number;
  target: number;
  burned?: number;
}) {
  const safeTarget = Math.max(1, target);
  const effectiveRemaining = target - consumed + burned;
  const pct = Math.min(100, Math.round((consumed / safeTarget) * 100));
  const overTarget = effectiveRemaining < 0;

  const size = 184;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={overTarget ? '#FB7185' : '#B8FF2E'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          {overTarget ? 'Over Budget' : 'Remaining'}
        </span>
        <span
          className={`font-mono text-3xl font-bold tabular-nums tracking-tight ${
            overTarget ? 'text-rose-400' : 'text-[#F5F7FA]'
          }`}
        >
          {Math.abs(effectiveRemaining).toLocaleString()}
        </span>
        <span className="text-xs text-zinc-400">kcal</span>
      </div>
    </div>
  );
}
