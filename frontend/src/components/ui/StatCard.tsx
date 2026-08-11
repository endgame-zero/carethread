import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon?: ReactNode;
  hint?: string;
  tone?: 'primary' | 'accent' | 'emerald' | 'amber' | 'ink';
}

const TONES = {
  primary: 'bg-primary-100 text-primary-800',
  accent: 'bg-accent-100 text-accent-800',
  emerald: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  ink: 'bg-ink-100 text-ink-700',
};

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'primary',
}: StatCardProps) {
  return (
    <div className="relative overflow-hidden border-l-4 border-primary-500 bg-white/70 px-5 py-4 shadow-card backdrop-blur-[1px] transition hover:shadow-card-hover">
      <div className="flex items-start gap-4">
        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}
          >
            {icon}
          </div>
        )}
        <div className="min-w-0 pt-0.5">
          <p className="text-[13px] font-semibold text-ink-500">{label}</p>
          <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink-950">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
        </div>
      </div>
    </div>
  );
}
