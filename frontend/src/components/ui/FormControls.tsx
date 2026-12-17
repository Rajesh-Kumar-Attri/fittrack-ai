import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  rightElement,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-zinc-300">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          className={`w-full rounded-xl border bg-[#0E1116] px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder:text-zinc-500 transition focus:outline-none focus:ring-2 ${
            error
              ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-white/10 focus:border-[#B8FF2E]/70 focus:ring-[#B8FF2E]/15'
          } ${rightElement ? 'pr-12' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">
            {rightElement}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, error, options, id, className = '', ...props }: SelectProps) {
  const selectId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-zinc-300">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded-xl border bg-[#0E1116] px-3.5 py-2.5 text-sm text-[#F5F7FA] transition focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
            : 'border-white/10 focus:border-[#B8FF2E]/70 focus:ring-[#B8FF2E]/15'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#12151A] text-[#F5F7FA]">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
