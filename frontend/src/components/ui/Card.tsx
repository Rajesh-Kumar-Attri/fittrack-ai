import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'dark' | 'elevated' | 'light';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

const VARIANT_MAP = {
  dark: 'bg-[#12151A] border border-white/[0.08] text-[#F5F7FA]',
  elevated: 'bg-[#181C23] border border-white/[0.1] text-[#F5F7FA] shadow-xl',
  light: 'bg-[#F5F7FA] border border-black/10 text-[#0A0C0F] shadow-xl',
};

export function Card({
  variant = 'dark',
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl transition-colors ${VARIANT_MAP[variant]} ${PADDING_MAP[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
