export type Role = 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'DOCTOR' | 'PATIENT';

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  tenantId: string | null;
  tenantSlug: string | null;
  tenantName?: string | null;
  profileId: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TenantWithCounts extends Tenant {
  doctorCount: number;
  patientCount: number;
  appointmentCount: number;
}

export interface Doctor {
  id: string;
  authUserId: string;
  fullName: string;
  email: string;
  phone: string | null;
  specialization: string;
  licenseNumber: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  authUserId: string;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  address: string | null;
  isActive: boolean;
  smsConsentAt: string | null;
  smsConsentSource: string | null;
  createdAt: string;
  updatedAt: string;
}

export type JourneyStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export interface JourneyStep {
  dayOffset: number;
  title: string;
  description: string;
  channel: 'sms' | 'in_person' | 'self_care';
  smsTemplate?: string;
}

export interface CareJourney {
  id: string;
  title: string;
  goal: string;
  clientBrief: string;
  status: JourneyStatus;
  steps: JourneyStep[];
  generatedBy: string | null;
  startedAt: string | null;
  createdAt: string;
  updatedAt: string;
  patientId: string;
  patientName: string | null;
  doctorId: string | null;
  doctorName: string | null;
}

export interface GeneratedJourneyDraft {
  patientId: string;
  patientName: string;
  doctorId: string | null;
  clientBrief: string;
  title: string;
  goal: string;
  steps: JourneyStep[];
  generatedBy: string;
}

export type AttentionFlag = 'ok' | 'due' | 'overdue' | 'no_consent';

export interface CaseloadItem {
  patientId: string;
  patientName: string;
  phone: string | null;
  smsConsentAt: string | null;
  nextAppointmentAt: string | null;
  lastAppointmentAt: string | null;
  daysSinceVisit: number | null;
  activeJourney: {
    id: string;
    title: string;
    goal: string;
    startedAt: string | null;
    stepCount: number;
  } | null;
  draftJourneyId: string | null;
  lastSmsAt: string | null;
  lastSmsStatus: string | null;
  attention: AttentionFlag;
}

export interface SmsMessage {
  id: string;
  patientId: string;
  patientName: string | null;
  journeyId: string | null;
  direction: string;
  toPhone: string;
  body: string;
  status: string;
  providerId: string | null;
  createdAt: string;
}

export interface DraftSmsResult {
  body: string;
  generatedBy: string;
  patientId: string;
  patientName: string;
  requiresHumanApproval: boolean;
}

export interface PhiAuditEntry {
  id: string;
  action: string;
  actorUserId: string | null;
  actorRole: string | null;
  patientId: string | null;
  resourceType: string | null;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface Appointment {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  reason: string;
  notes: string | null;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  patientId: string;
  patientName: string;
  createdAt: string;
}

export interface TenantStats {
  tenant: Tenant;
  counts: {
    doctorCount: number;
    patientCount: number;
    appointmentCount: number;
  };
  doctors: Doctor[];
  patients: Patient[];
}

export interface HospitalStats {
  counts: {
    doctorCount: number;
    patientCount: number;
    appointmentCount: number;
    upcomingCount: number;
    todayCount: number;
  };
  statusBreakdown: Record<AppointmentStatus, number>;
  recentAppointments: Array<{
    id: string;
    scheduledAt: string;
    status: AppointmentStatus;
    reason: string;
    doctorName: string;
    patientName: string;
  }>;
}
