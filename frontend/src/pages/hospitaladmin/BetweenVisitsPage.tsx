import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { engagementApi } from '../../api/engagement.api';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { MessageIcon, SparklesIcon } from '../../components/ui/Icons';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchField } from '../../components/ui/SearchField';
import { SectionLoader, Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { AttentionFlag, CaseloadItem } from '../../types';

const ATTENTION: Record<
  AttentionFlag,
  { label: string; tone: 'slate' | 'green' | 'red' | 'primary' }
> = {
  ok: { label: 'On track', tone: 'green' },
  due: { label: 'Check-in due', tone: 'primary' },
  overdue: { label: 'Needs attention', tone: 'red' },
  no_consent: { label: 'No SMS consent', tone: 'slate' },
};

export function BetweenVisitsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [composeFor, setComposeFor] = useState<CaseloadItem | null>(null);

  const { data: caseload, isLoading } = useQuery({
    queryKey: ['engagement-caseload'],
    queryFn: engagementApi.caseload,
  });

  const { data: audit } = useQuery({
    queryKey: ['engagement-audit'],
    queryFn: engagementApi.audit,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !caseload) return caseload ?? [];
    return caseload.filter(
      (c) =>
        c.patientName.toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q) ||
        c.attention.includes(q),
    );
  }, [caseload, query]);

  const consentMutation = useMutation({
    mutationFn: (patientId: string) =>
      engagementApi.recordConsent(patientId, 'staff_recorded'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['engagement-caseload'] });
      qc.invalidateQueries({ queryKey: ['engagement-audit'] });
      toast('SMS consent recorded');
    },
  });

  const needsAttention =
    caseload?.filter((c) => c.attention !== 'ok').length ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Engagement"
        title="Between visits"
        subtitle="Check in by SMS, watch journey progress, and only send what a human has actually approved."
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card px-5 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            Caseload
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink-950">
            {caseload?.length ?? 0}
          </p>
        </div>
        <div className="card px-5 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            Needs attention
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink-950">
            {needsAttention}
          </p>
        </div>
        <div className="card px-5 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            With SMS consent
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink-950">
            {caseload?.filter((c) => c.smsConsentAt).length ?? 0}
          </p>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="panel-header">
          <p className="text-sm font-semibold text-ink-600">Patient caseload</p>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search caseload…"
            className="w-full sm:w-72"
          />
        </div>

        {isLoading ? (
          <SectionLoader />
        ) : !filtered.length ? (
          <EmptyState
            icon={<MessageIcon />}
            title="No patients in caseload"
            description="Register patients to begin between-visit engagement."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-head">
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Journey</th>
                  <th className="px-6 py-3.5">Last / next</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.patientId} className="table-row">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-ink-900">
                        {row.patientName}
                      </div>
                      <div className="text-xs text-ink-400">
                        {row.phone ?? 'No phone'}
                        {row.smsConsentAt ? ' · SMS OK' : ''}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-ink-600">
                      {row.activeJourney ? (
                        <div>
                          <div className="font-medium text-ink-800">
                            {row.activeJourney.title}
                          </div>
                          <div className="text-xs text-ink-400">
                            {row.activeJourney.stepCount} steps
                          </div>
                        </div>
                      ) : row.draftJourneyId ? (
                        <span className="text-ink-400">Draft ready</span>
                      ) : (
                        <span className="text-ink-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-ink-500">
                      <div>
                        Last:{' '}
                        {row.lastAppointmentAt
                          ? formatDateTime(row.lastAppointmentAt)
                          : '—'}
                      </div>
                      <div className="mt-0.5">
                        Next:{' '}
                        {row.nextAppointmentAt
                          ? formatDateTime(row.nextAppointmentAt)
                          : '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge tone={ATTENTION[row.attention].tone}>
                        {ATTENTION[row.attention].label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap justify-end gap-2">
                        {!row.smsConsentAt && (
                          <button
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                            disabled={consentMutation.isPending}
                            onClick={() =>
                              consentMutation.mutate(row.patientId)
                            }
                          >
                            Record consent
                          </button>
                        )}
                        <button
                          className="btn-primary !px-3 !py-1.5 text-xs"
                          onClick={() => setComposeFor(row)}
                          disabled={!row.phone}
                        >
                          <MessageIcon width={14} height={14} />
                          Message
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {audit && audit.length > 0 && (
        <div className="panel mt-6 overflow-hidden">
          <div className="panel-header">
            <div>
              <h2 className="font-display text-base font-bold text-ink-900">
                PHI audit trail
              </h2>
              <p className="text-sm text-ink-400">
                Metadata only — message bodies are never stored in the audit log.
              </p>
            </div>
          </div>
          <ul className="divide-y divide-ink-50 max-h-64 overflow-y-auto">
            {audit.slice(0, 20).map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-ink-800">{e.action}</span>
                  <span className="text-ink-400">
                    {' '}
                    · {e.actorRole ?? 'system'}
                  </span>
                </div>
                <span className="shrink-0 text-xs text-ink-400">
                  {formatDateTime(e.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {composeFor && (
        <ComposeSmsModal
          row={composeFor}
          onClose={() => setComposeFor(null)}
          onSent={() => {
            qc.invalidateQueries({ queryKey: ['engagement-caseload'] });
            qc.invalidateQueries({ queryKey: ['engagement-audit'] });
            setComposeFor(null);
            toast('SMS sent (or mocked to console)');
          }}
        />
      )}
    </div>
  );
}

function ComposeSmsModal({
  row,
  onClose,
  onSent,
}: {
  row: CaseloadItem;
  onClose: () => void;
  onSent: () => void;
}) {
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const draftMutation = useMutation({
    mutationFn: () =>
      engagementApi.draftSms({
        patientId: row.patientId,
        journeyId: row.activeJourney?.id,
      }),
    onSuccess: (draft) => {
      setBody(draft.body);
      setError(null);
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      engagementApi.sendSms({
        patientId: row.patientId,
        body,
        journeyId: row.activeJourney?.id,
      }),
    onSuccess: onSent,
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Message ${row.patientName}`}
      description="AI can draft. You approve and send — humans do the uplifting."
      footer={
        <button
          type="button"
          className="btn-primary"
          disabled={
            !body.trim() || !row.smsConsentAt || sendMutation.isPending
          }
          onClick={() => sendMutation.mutate()}
        >
          {sendMutation.isPending && <Spinner className="h-4 w-4" />}
          Approve &amp; send
        </button>
      }
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}
        {!row.smsConsentAt && (
          <ErrorBanner message="Record SMS consent before sending." />
        )}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="label mb-0">Message</label>
            <button
              type="button"
              className="btn-ghost !px-2 !py-1 text-xs"
              onClick={() => draftMutation.mutate()}
              disabled={draftMutation.isPending}
            >
              {draftMutation.isPending ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <SparklesIcon width={14} height={14} />
              )}
              AI draft
            </button>
          </div>
          <textarea
            className="input min-h-[120px]"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write or generate a check-in…"
            maxLength={480}
          />
          <p className="mt-1 text-xs text-ink-400">{body.length}/480</p>
        </div>
      </div>
    </Modal>
  );
}
