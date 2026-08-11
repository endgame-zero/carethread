import type { AppointmentStatus } from '../../types';

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  SCHEDULED: 'bg-primary-50 text-primary-800 ring-primary-600/15',
  COMPLETED: 'bg-emerald-50 text-emerald-800 ring-emerald-600/15',
  CANCELLED: 'bg-ink-100 text-ink-600 ring-ink-500/15',
  NO_SHOW: 'bg-amber-50 text-amber-800 ring-amber-600/15',
};

const STATUS_DOT: Record<AppointmentStatus, string> = {
  SCHEDULED: 'bg-primary-500',
  COMPLETED: 'bg-emerald-500',
  CANCELLED: 'bg-ink-400',
  NO_SHOW: 'bg-amber-500',
};

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No-show',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-sm ${STATUS_DOT[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Badge({
  children,
  tone = 'slate',
}: {
  children: React.ReactNode;
  tone?: 'slate' | 'green' | 'red' | 'primary';
}) {
  const tones = {
    slate: 'bg-ink-100 text-ink-600 ring-ink-500/15',
    green: 'bg-emerald-50 text-emerald-800 ring-emerald-600/15',
    red: 'bg-red-50 text-red-700 ring-red-600/15',
    primary: 'bg-primary-50 text-primary-800 ring-primary-600/15',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
