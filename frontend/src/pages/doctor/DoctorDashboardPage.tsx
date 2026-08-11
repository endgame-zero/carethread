import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { appointmentsApi } from '../../api/appointments.api';
import { useAuth } from '../../auth/AuthContext';
import { AppointmentsTable } from '../../components/AppointmentsTable';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { CalendarIcon, CheckIcon, ClockIcon } from '../../components/ui/Icons';
import { PageHeader } from '../../components/ui/PageHeader';
import { SegmentedTabs } from '../../components/ui/SegmentedTabs';
import { SectionLoader } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { formatDateTime } from '../../lib/format';

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const [view, setView] = useState<'upcoming' | 'history'>('upcoming');

  const upcoming = useQuery({
    queryKey: ['appointments', 'upcoming'],
    queryFn: () => appointmentsApi.list('upcoming'),
  });
  const history = useQuery({
    queryKey: ['appointments', 'history'],
    queryFn: () => appointmentsApi.list('history'),
  });

  const active = view === 'upcoming' ? upcoming : history;
  const next = upcoming.data?.[0];
  const displayName =
    user?.fullName?.replace(/^Dr\.?\s+/i, '') ?? 'Doctor';

  return (
    <div>
      <PageHeader
        eyebrow="Physician"
        title={`Dr. ${displayName}`}
        subtitle={`Your visits at ${user?.tenantName ?? 'the hospital'} — what’s next and what’s already done.`}
      />

      {next && (
        <div className="mb-6 overflow-hidden rounded-2xl bg-ink-sheen p-5 text-white shadow-soft sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-200/80">
            Next patient
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight">
                {next.patientName}
              </h2>
              <p className="mt-1 text-sm text-primary-100/85">{next.reason}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-semibold">{formatDateTime(next.scheduledAt)}</p>
              <div className="mt-2">
                <StatusBadge status={next.status} />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Upcoming appointments"
          value={upcoming.data?.length ?? 0}
          icon={<CalendarIcon />}
          tone="primary"
        />
        <StatCard
          label="Completed visits"
          value={
            history.data?.filter((a) => a.status === 'COMPLETED').length ?? 0
          }
          icon={<CheckIcon />}
          tone="emerald"
        />
        <StatCard
          label="Past appointments"
          value={history.data?.length ?? 0}
          icon={<ClockIcon />}
          tone="ink"
        />
      </div>

      <div className="mb-4 mt-6">
        <SegmentedTabs
          value={view}
          onChange={setView}
          tabs={[
            {
              value: 'upcoming',
              label: 'Upcoming',
              count: upcoming.data?.length,
            },
            { value: 'history', label: 'History', count: history.data?.length },
          ]}
        />
      </div>

      <div className="panel overflow-hidden">
        {active.isLoading ? (
          <SectionLoader />
        ) : !active.data || active.data.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon />}
            title={
              view === 'upcoming'
                ? 'No upcoming appointments'
                : 'No past appointments'
            }
            description="Appointments scheduled for you by the hospital will appear here."
          />
        ) : (
          <AppointmentsTable appointments={active.data} hideDoctor />
        )}
      </div>
    </div>
  );
}
