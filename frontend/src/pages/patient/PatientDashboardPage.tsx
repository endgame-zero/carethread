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

export function PatientDashboardPage() {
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
  const nextAppointment = upcoming.data?.[0];
  const firstName = user?.fullName?.split(' ')[0] ?? '';

  return (
    <div>
      <PageHeader
        eyebrow="My care"
        title={`Hello, ${firstName}`}
        subtitle={`Upcoming and past visits at ${user?.tenantName ?? 'your hospital'}.`}
      />

      {nextAppointment && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-primary-200/60 bg-gradient-to-br from-primary-50 via-white to-sky-50 p-5 shadow-card sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-700">
            Upcoming visit
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-950">
                {nextAppointment.doctorName}
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                {nextAppointment.doctorSpecialization}
                {nextAppointment.reason ? ` · ${nextAppointment.reason}` : ''}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-semibold text-ink-800">
                {formatDateTime(nextAppointment.scheduledAt)}
              </p>
              <div className="mt-2">
                <StatusBadge status={nextAppointment.status} />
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
          label="Next visit"
          value={
            nextAppointment
              ? new Date(nextAppointment.scheduledAt).toLocaleDateString(
                  undefined,
                  { month: 'short', day: 'numeric' },
                )
              : '—'
          }
          hint={
            nextAppointment ? `with ${nextAppointment.doctorName}` : undefined
          }
          icon={<ClockIcon />}
          tone="amber"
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
            description="Appointments booked for you by the hospital will appear here."
          />
        ) : (
          <AppointmentsTable appointments={active.data} hidePatient />
        )}
      </div>
    </div>
  );
}
