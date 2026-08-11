import { api } from '../lib/api';
import type { CareJourney, GeneratedJourneyDraft, JourneyStep } from '../types';

export interface GenerateJourneyPayload {
  patientId: string;
  clientBrief: string;
  goalHint?: string;
  doctorId?: string;
}

export interface CreateJourneyPayload {
  patientId: string;
  doctorId?: string;
  title: string;
  clientBrief: string;
  goal: string;
  steps: JourneyStep[];
  generatedBy?: string;
}

export const journeysApi = {
  list: () => api.get<CareJourney[]>('/journeys').then((r) => r.data),
  get: (id: string) =>
    api.get<CareJourney>(`/journeys/${id}`).then((r) => r.data),
  generate: (payload: GenerateJourneyPayload) =>
    api
      .post<GeneratedJourneyDraft>('/journeys/generate', payload)
      .then((r) => r.data),
  create: (payload: CreateJourneyPayload) =>
    api.post<CareJourney>('/journeys', payload).then((r) => r.data),
  activate: (id: string) =>
    api.post<CareJourney>(`/journeys/${id}/activate`).then((r) => r.data),
  remove: (id: string) => api.delete(`/journeys/${id}`),
};
