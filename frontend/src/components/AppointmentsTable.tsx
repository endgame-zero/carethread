import type { ReactNode } from 'react';
import type { Appointment } from '../types';
import { StatusBadge } from './ui/Badge';
import { formatDateTime } from '../lib/format';
import { Avatar } from './ui/Avatar';

interface Props {
  appointments: Appointment[];
  /** Hide the doctor column (e.g. on a doctor's own schedule). */
  hideDoctor?: boolean;
  /** Hide the patient column (e.g. on a patient's own view). */
  hidePatient?: boolean;
  renderActions?: (appointment: Appointment) => ReactNode;
}

export function AppointmentsTable({
  appointments,
  hideDoctor,
  hidePatient,
  renderActions,
}: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="table-head">
            <th className="px-6 py-3.5">When</th>
            {!hidePatient && <th className="px-6 py-3.5">Patient</th>}
            {!hideDoctor && <th className="px-6 py-3.5">Doctor</th>}
            <th className="px-6 py-3.5">Reason</th>
            <th className="px-6 py-3.5">Status</th>
            {renderActions && <th className="px-6 py-3.5" />}
          </tr>
        </thead>
        <tbody>
          {appointments.map((a) => (
            <tr key={a.id} className="table-row">
              <td className="whitespace-nowrap px-6 py-4">
                <div className="font-semibold text-ink-900">
                  {formatDateTime(a.scheduledAt)}
                </div>
                <div className="mt-0.5 text-xs font-medium text-ink-400">
                  {a.durationMinutes} min
                </div>
              </td>
              {!hidePatient && (
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={a.patientName} size="sm" />
                    <span className="font-semibold text-ink-800">
                      {a.patientName}
                    </span>
                  </div>
                </td>
              )}
              {!hideDoctor && (
                <td className="px-6 py-4">
                  <div className="font-medium text-ink-800">{a.doctorName}</div>
                  <div className="text-xs text-ink-400">
                    {a.doctorSpecialization}
                  </div>
                </td>
              )}
              <td className="max-w-xs px-6 py-4 text-ink-500">
                <div className="truncate font-medium">{a.reason}</div>
                {a.notes && (
                  <div className="truncate text-xs text-ink-400">{a.notes}</div>
                )}
              </td>
              <td className="px-6 py-4">
                <StatusBadge status={a.status} />
              </td>
              {renderActions && (
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-1">{renderActions(a)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
