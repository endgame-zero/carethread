import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { doctorsApi } from '../../api/doctors.api';
import { journeysApi } from '../../api/journeys.api';
import { patientsApi } from '../../api/patients.api';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { PathIcon, SparklesIcon, TrashIcon } from '../../components/ui/Icons';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchField } from '../../components/ui/SearchField';
import { SectionLoader, Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { CareJourney, GeneratedJourneyDraft, JourneyStatus } from '../../types';

const STATUS_TONE: Record<
  JourneyStatus,
  'slate' | 'green' | 'primary' | 'red'
> = {
  DRAFT: 'slate',
  ACTIVE: 'primary',
  COMPLETED: 'green',
  ARCHIVED: 'slate',
};

export function JourneysPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [detail, setDetail] = useState<CareJourney | null>(null);
  const [toDelete, setToDelete] = useState<CareJourney | null>(null);

  const { data: journeys, isLoading } = useQuery({
    queryKey: ['journeys'],
    queryFn: journeysApi.list,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !journeys) return journeys ?? [];
    return journeys.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        (j.patientName ?? '').toLowerCase().includes(q) ||
        j.goal.toLowerCase().includes(q),
    );
  }, [journeys, query]);

  const activateMutation = useMutation({
    mutationFn: (id: string) => journeysApi.activate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['journeys'] });
      qc.invalidateQueries({ queryKey: ['engagement-caseload'] });
      toast('Journey activated');
      setDetail(null);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => journeysApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['journeys'] });
      setToDelete(null);
      setDetail(null);
      toast('Journey deleted');
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="AI journeys"
        title="Care journeys"
        subtitle="Paste a short patient brief, get a between-visit plan back, then tweak it and turn it on when you’re ready."
        action={
          <button className="btn-primary" onClick={() => setBuilderOpen(true)}>
            <SparklesIcon />
            Build journey
          </button>
        }
      />

      <div className="panel overflow-hidden">
        <div className="panel-header">
          <p className="text-sm font-semibold text-ink-600">
            {journeys?.length ?? 0} journey
            {(journeys?.length ?? 0) === 1 ? '' : 's'}
          </p>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search journeys…"
            className="w-full sm:w-72"
          />
        </div>

        {isLoading ? (
          <SectionLoader />
        ) : !journeys?.length ? (
          <EmptyState
            icon={<PathIcon />}
            title="No journeys yet"
            description="Describe a patient and let AI draft a multi-step engagement plan. Use Build journey above to start."
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="No matches" description={`Nothing matched “${query}”.`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-head">
                  <th className="px-6 py-3.5">Journey</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Steps</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((j) => (
                  <tr
                    key={j.id}
                    className="table-row cursor-pointer"
                    onClick={() => setDetail(j)}
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-ink-900">{j.title}</div>
                      <div className="text-xs text-ink-400 truncate max-w-xs">
                        {j.goal}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-ink-700">
                      {j.patientName}
                    </td>
                    <td className="px-6 py-4 text-ink-500">{j.steps.length}</td>
                    <td className="px-6 py-4">
                      <Badge tone={STATUS_TONE[j.status]}>{j.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        className="icon-btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setToDelete(j);
                        }}
                        aria-label="Delete"
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {builderOpen && (
        <JourneyBuilderModal
          onClose={() => setBuilderOpen(false)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['journeys'] });
            setBuilderOpen(false);
            toast('Journey saved as draft');
          }}
        />
      )}

      {detail && (
        <Modal
          open
          onClose={() => setDetail(null)}
          title={detail.title}
          description={detail.goal}
          size="lg"
          footer={
            detail.status === 'DRAFT' ? (
              <button
                className="btn-primary"
                disabled={activateMutation.isPending}
                onClick={() => activateMutation.mutate(detail.id)}
              >
                {activateMutation.isPending && <Spinner className="h-4 w-4" />}
                Activate journey
              </button>
            ) : undefined
          }
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs text-ink-500">
              <Badge tone={STATUS_TONE[detail.status]}>{detail.status}</Badge>
              <span>Patient: {detail.patientName}</span>
              {detail.generatedBy && <span>· AI: {detail.generatedBy}</span>}
              {detail.startedAt && (
                <span>· Started {formatDateTime(detail.startedAt)}</span>
              )}
            </div>
            <p className="whitespace-pre-wrap text-sm text-ink-600">
              {detail.clientBrief}
            </p>
            <ol className="space-y-3">
              {detail.steps.map((s, i) => (
                <li
                  key={`${s.dayOffset}-${i}`}
                  className="rounded-xl border border-ink-100 bg-ink-50/50 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink-900">
                      Day {s.dayOffset}: {s.title}
                    </p>
                    <Badge tone="primary">{s.channel}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink-600">{s.description}</p>
                  {s.smsTemplate && (
                    <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-ink-500 ring-1 ring-ink-100">
                      SMS: {s.smsTemplate}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete journey"
        message={`Delete “${toDelete?.title}”? This cannot be undone.`}
        confirmLabel="Delete"
        loading={removeMutation.isPending}
        onConfirm={() => toDelete && removeMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function JourneyBuilderModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: patientsApi.list,
  });
  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: doctorsApi.list,
  });

  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [clientBrief, setClientBrief] = useState('');
  const [goalHint, setGoalHint] = useState('');
  const [draft, setDraft] = useState<GeneratedJourneyDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateMutation = useMutation({
    mutationFn: () =>
      journeysApi.generate({
        patientId,
        clientBrief,
        goalHint: goalHint || undefined,
        doctorId: doctorId || undefined,
      }),
    onSuccess: (data) => {
      setDraft(data);
      setError(null);
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!draft) throw new Error('No draft');
      return journeysApi.create({
        patientId: draft.patientId,
        doctorId: draft.doctorId ?? undefined,
        title: draft.title,
        clientBrief: draft.clientBrief,
        goal: draft.goal,
        steps: draft.steps,
        generatedBy: draft.generatedBy,
      });
    },
    onSuccess: onSaved,
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Build care journey"
      description="Describe the client. AI returns a full personalized plan — you stay in control."
      size="lg"
      footer={
        !draft ? (
          <button
            type="button"
            className="btn-primary"
            disabled={
              !patientId ||
              clientBrief.trim().length < 20 ||
              generateMutation.isPending
            }
            onClick={() => generateMutation.mutate()}
          >
            {generateMutation.isPending ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <SparklesIcon />
            )}
            Generate with AI
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setDraft(null)}
            >
              Back
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending && <Spinner className="h-4 w-4" />}
              Save draft
            </button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}

        {!draft ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Patient</label>
                <select
                  className="input"
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                >
                  <option value="">Select…</option>
                  {patients?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Doctor (optional)</label>
                <select
                  className="input"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                >
                  <option value="">Any</option>
                  {doctors?.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Goal hint (optional)</label>
              <input
                className="input"
                value={goalHint}
                onChange={(e) => setGoalHint(e.target.value)}
                placeholder="Medication adherence, home PT, anxiety management…"
              />
            </div>
            <div>
              <label className="label">Client brief</label>
              <textarea
                className="input min-h-[120px]"
                required
                minLength={20}
                value={clientBrief}
                onChange={(e) => setClientBrief(e.target.value)}
                placeholder="Describe the patient, their goals, barriers, and what support they need between visits…"
              />
            </div>
          </>
        ) : (
          <>
            <div className="callout">
              Draft from <strong>{draft.generatedBy}</strong> for{' '}
              <strong>{draft.patientName}</strong>. Edit fields below, then save.
            </div>
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                value={draft.title}
                onChange={(e) =>
                  setDraft({ ...draft, title: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">Goal</label>
              <input
                className="input"
                value={draft.goal}
                onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
              />
            </div>
            <ol className="space-y-2">
              {draft.steps.map((s, i) => (
                <li
                  key={`${s.dayOffset}-${i}`}
                  className="rounded-xl border border-ink-100 px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-ink-800">
                    Day {s.dayOffset}: {s.title}
                  </span>
                  <span className="text-ink-400"> · {s.channel}</span>
                  <p className="mt-0.5 text-ink-500">{s.description}</p>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </Modal>
  );
}
