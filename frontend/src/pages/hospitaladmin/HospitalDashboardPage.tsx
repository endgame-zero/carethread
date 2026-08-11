import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { statsApi } from '../../api/stats.api';
import { useAuth } from '../../auth/AuthContext';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  CalendarIcon,
  ClockIcon,
  DoctorIcon,
  PatientIcon,
} from '../../components/ui/Icons';
import { PageHeader } from '../../components/ui/PageHeader';
import { FullPageLoader } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { formatDateTime } from '../../lib/format';
import type { AppointmentStatus } from '../../types';

const STATUS_META: Record<AppointmentStatus, { label: string; color: string }> = {
  SCHEDULED: { label: 'Scheduled', color: 'bg-primary-500' },
  COMPLETED: { label: 'Completed', color: 'bg-emerald-500' },
  CANCELLED: { label: 'Cancelled', color: 'bg-ink-400' },
  NO_SHOW: { label: 'No-show', color: 'bg-amber-500' },
};

export function HospitalDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['hospital-stats'],
    queryFn: statsApi.hospital,
  });

  if (isLoading || !data) return <FullPageLoader />;

  const { counts, statusBreakdown, recentAppointments } = data;
  const totalStatus =
    Object.values(statusBreakdown).reduce((a, b) => a + b, 0) || 1;
  const firstName = user?.fullName?.split(' ')[0] ?? 'Administrator';

  return (
    <div>
      <PageHeader
        eyebrow="Today at a glance"
        title={`Hey ${firstName}`}
        subtitle={`Here’s what’s going on at ${user?.tenantName ?? 'your hospital'} — who’s on the roster, what’s coming up, and the latest visits.`}
        action={
          <Link to="/hospital/appointments" className="btn-primary">
            <CalendarIcon />
            Open schedule
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Doctors"
          value={counts.doctorCount}
          icon={<DoctorIcon />}
          tone="primary"
        />
        <StatCard
          label="Patients"
          value={counts.patientCount}
          icon={<PatientIcon />}
          tone="ink"
        />
        <StatCard
          label="Upcoming"
          value={counts.upcomingCount}
          icon={<CalendarIcon />}
          tone="accent"
        />
        <StatCard
          label="On the books today"
          value={counts.todayCount}
          icon={<ClockIcon />}
          tone="amber"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="panel p-6">
          <h2 className="font-display text-base font-bold text-ink-900">
            How visits are landing
          </h2>
          <p className="mt-0.5 text-sm text-ink-400">
            {counts.appointmentCount} visits on file
          </p>
          <div className="mt-6 space-y-5">
            {(Object.keys(STATUS_META) as AppointmentStatus[]).map((status) => {
              const value = statusBreakdown[status] ?? 0;
              const pct = Math.round((value / totalStatus) * 100);
              return (
                <div key={status}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink-600">
                      {STATUS_META[status].label}
                    </span>
                    <span className="font-bold text-ink-900">
                      {value}
                      <span className="ml-1.5 font-medium text-ink-400">
                        {pct}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${STATUS_META[status].color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel lg:col-span-2">
          <div className="panel-header">
            <div>
              <h2 className="font-display text-base font-bold text-ink-900">
                Latest visits
              </h2>
              <p className="text-sm text-ink-400">What just happened around the hospital</p>
            </div>
            <Link
              to="/hospital/appointments"
              className="text-sm font-semibold text-primary-700 hover:text-primary-800"
            >
              View all
            </Link>
          </div>
          {recentAppointments.length === 0 ? (
            <EmptyState
              icon={<CalendarIcon />}
              title="No appointments yet"
              description="Scheduled appointments will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    <th className="px-6 py-3.5">Patient</th>
                    <th className="px-6 py-3.5">Doctor</th>
                    <th className="px-6 py-3.5">When</th>
                    <th className="px-6 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAppointments.map((a) => (
                    <tr key={a.id} className="table-row">
                      <td className="px-6 py-3.5 font-semibold text-ink-900">
                        {a.patientName}
                      </td>
                      <td className="px-6 py-3.5 text-ink-600">{a.doctorName}</td>
                      <td className="px-6 py-3.5 text-ink-500">
                        {formatDateTime(a.scheduledAt)}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={a.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
