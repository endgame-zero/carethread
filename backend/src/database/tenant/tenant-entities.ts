import { Appointment } from './entities/appointment.entity';
import { CareJourney } from './entities/care-journey.entity';
import { Doctor } from './entities/doctor.entity';
import { Patient } from './entities/patient.entity';
import { PhiAuditLog } from './entities/phi-audit-log.entity';
import { SmsMessage } from './entities/sms-message.entity';

/** The set of entities that make up every per-tenant database schema. */
export const TENANT_ENTITIES = [
  Doctor,
  Patient,
  Appointment,
  CareJourney,
  SmsMessage,
  PhiAuditLog,
];
