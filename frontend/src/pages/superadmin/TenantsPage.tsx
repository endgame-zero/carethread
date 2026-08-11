import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  tenantsApi,
  type CreateTenantPayload,
} from '../../api/tenants.api';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import {
  DoctorIcon,
  HospitalIcon,
  PatientIcon,
  PlusIcon,
  TrashIcon,
} from '../../components/ui/Icons';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchField } from '../../components/ui/SearchField';
import { SectionLoader, Spinner } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { useToast } from '../../components/ui/Toast';
import { getErrorMessage } from '../../lib/api';
import type { TenantWithCounts } from '../../types';

export function TenantsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TenantWithCounts | null>(null);
  const [query, setQuery] = useState('');

  const { data: tenants, isLoading } = useQuery({
    queryKey: ['tenants'],
    queryFn: tenantsApi.list,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !tenants) return tenants ?? [];
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        (t.email ?? '').toLowerCase().includes(q),
    );
  }, [tenants, query]);

  const removeMutation = useMutation({
    mutationFn: (id: string) => tenantsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] });
      setToDelete(null);
      toast('Hospital deleted');
    },
  });

  const totals = (tenants ?? []).reduce(
    (acc, t) => ({
      doctors: acc.doctors + t.doctorCount,
      patients: acc.patients + t.patientCount,
      appointments: acc.appointments + t.appointmentCount,
    }),
    { doctors: 0, patients: 0, appointments: 0 },
  );

  return (
    <div>
      <PageHeader
        eyebrow="Platform"
        title="Hospitals"
        subtitle="Spin up hospitals, keep them healthy, and peek at how each one is doing."
        action={
          <button className="btn-primary" onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            Add hospital
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Hospitals"
          value={tenants?.length ?? 0}
          icon={<HospitalIcon />}
          tone="primary"
        />
        <StatCard
          label="Total doctors"
          value={totals.doctors}
          icon={<DoctorIcon />}
          tone="sky"
        />
        <StatCard
          label="Total patients"
          value={totals.patients}
          icon={<PatientIcon />}
          tone="ink"
        />
        <StatCard
          label="Total appointments"
          value={totals.appointments}
          tone="emerald"
        />
      </div>

      <div className="panel mt-6 overflow-hidden">
        <div className="panel-header">
          <p className="text-sm font-semibold text-ink-600">
            {tenants?.length ?? 0} hospital{(tenants?.length ?? 0) === 1 ? '' : 's'}
          </p>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search hospitals…"
            className="w-full sm:w-72"
          />
        </div>

        {isLoading ? (
          <SectionLoader />
        ) : !tenants || tenants.length === 0 ? (
          <EmptyState
            icon={<HospitalIcon />}
            title="No hospitals yet"
            description="Create your first hospital to start onboarding staff and patients."
            action={
              <button className="btn-primary" onClick={() => setCreateOpen(true)}>
                <PlusIcon />
                Add hospital
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matches"
            description={`Nothing matched “${query}”.`}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-head">
                  <th className="px-6 py-3.5">Hospital</th>
                  <th className="px-6 py-3.5">Doctors</th>
                  <th className="px-6 py-3.5">Patients</th>
                  <th className="px-6 py-3.5">Appointments</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    className="table-row cursor-pointer"
                    onClick={() => navigate(`/admin/tenants/${t.id}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-ink-900">{t.name}</div>
                      <div className="text-xs text-ink-400">
                        {t.slug} · {t.email ?? 'no contact email'}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-ink-700">
                      {t.doctorCount}
                    </td>
                    <td className="px-6 py-4 font-semibold text-ink-700">
                      {t.patientCount}
                    </td>
                    <td className="px-6 py-4 font-semibold text-ink-700">
                      {t.appointmentCount}
                    </td>
                    <td className="px-6 py-4">
                      {t.isActive ? (
                        <Badge tone="green">Active</Badge>
                      ) : (
                        <Badge tone="slate">Inactive</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        className="icon-btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setToDelete(t);
                        }}
                        aria-label={`Delete ${t.name}`}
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

      <CreateTenantModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          qc.invalidateQueries({ queryKey: ['tenants'] });
          setCreateOpen(false);
          toast('Hospital created — admin invite sent');
        }}
      />

      <ConfirmDialog
        open={!!toDelete}
        title="Delete hospital"
        message={`Permanently delete "${toDelete?.name}"? This drops its entire database, including all doctors, patients and appointments. This cannot be undone.`}
        confirmLabel="Delete hospital"
        loading={removeMutation.isPending}
        onConfirm={() => toDelete && removeMutation.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function CreateTenantModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const empty: CreateTenantPayload = {
    name: '',
    slug: '',
    address: '',
    phone: '',
    email: '',
    adminFullName: '',
    adminEmail: '',
  };
  const [form, setForm] = useState<CreateTenantPayload>(empty);

  const mutation = useMutation({
    mutationFn: (payload: CreateTenantPayload) => tenantsApi.create(payload),
    onSuccess: () => {
      setForm(empty);
      onCreated();
    },
  });

  const set = (key: keyof CreateTenantPayload, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const slugify = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add hospital"
      description="Provisions a dedicated database and its first administrator."
      size="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate(form);
        }}
        className="space-y-5"
      >
        {mutation.isError && (
          <ErrorBanner message={getErrorMessage(mutation.error)} />
        )}

        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            Hospital details
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => {
                  set('name', e.target.value);
                  if (!form.slug || form.slug === slugify(form.name))
                    set('slug', slugify(e.target.value));
                }}
                placeholder="St. Mary's General Hospital"
              />
            </div>
            <div>
              <label className="label">Slug</label>
              <input
                className="input font-mono"
                required
                pattern="[a-z][a-z0-9-]{1,60}"
                title="Lowercase letters, digits and hyphens; must start with a letter."
                value={form.slug}
                onChange={(e) => set('slug', e.target.value)}
                placeholder="st-marys"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input
                className="input"
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                placeholder="128 Trinity Avenue, Boston, MA"
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="+1 (617) 555-0142"
              />
            </div>
            <div>
              <label className="label">Contact email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="contact@hospital.io"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-ink-100 pt-5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">
            Hospital administrator
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Full name</label>
              <input
                className="input"
                required
                value={form.adminFullName}
                onChange={(e) => set('adminFullName', e.target.value)}
                placeholder="Margaret Whitfield"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={form.adminEmail}
                onChange={(e) => set('adminEmail', e.target.value)}
                placeholder="admin@hospital.io"
              />
            </div>
          </div>
          <div className="callout mt-4">
            An email invitation will be sent to the administrator so they can set
            their own password and sign in.
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-5">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending && <Spinner className="h-4 w-4" />}
            Create hospital
          </button>
        </div>
      </form>
    </Modal>
  );
}
