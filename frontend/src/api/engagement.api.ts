import { api } from '../lib/api';
import type {
  CaseloadItem,
  DraftSmsResult,
  PhiAuditEntry,
  SmsMessage,
} from '../types';

export const engagementApi = {
  caseload: () =>
    api.get<CaseloadItem[]>('/engagement/caseload').then((r) => r.data),
  messages: (patientId?: string) =>
    api
      .get<SmsMessage[]>('/engagement/messages', {
        params: patientId ? { patientId } : undefined,
      })
      .then((r) => r.data),
  audit: () =>
    api.get<PhiAuditEntry[]>('/engagement/audit').then((r) => r.data),
  recordConsent: (patientId: string, source?: string) =>
    api
      .post(`/engagement/consent/${patientId}`, { source })
      .then((r) => r.data),
  draftSms: (payload: {
    patientId: string;
    journeyId?: string;
    stepTitle?: string;
  }) =>
    api
      .post<DraftSmsResult>('/engagement/draft-sms', payload)
      .then((r) => r.data),
  sendSms: (payload: {
    patientId: string;
    body: string;
    journeyId?: string;
  }) => api.post<SmsMessage>('/engagement/sms', payload).then((r) => r.data),
};
