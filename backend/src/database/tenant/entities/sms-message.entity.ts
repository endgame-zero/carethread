import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  SmsDeliveryStatus,
  SmsDirection,
} from '../../../common/enums/sms-status.enum';
import { CareJourney } from './care-journey.entity';
import { Patient } from './patient.entity';

/** HIPAA-aware SMS engagement record (outbound check-ins / reminders). */
@Entity('sms_messages')
export class SmsMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  patientId: string;

  @ManyToOne(() => Patient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patientId' })
  patient: Patient;

  @Column({ type: 'uuid', nullable: true })
  journeyId: string | null;

  @ManyToOne(() => CareJourney, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'journeyId' })
  journey: CareJourney | null;

  @Column({
    type: 'enum',
    enum: SmsDirection,
    default: SmsDirection.OUTBOUND,
  })
  direction: SmsDirection;

  @Column({ length: 30 })
  toPhone: string;

  @Column({ type: 'text' })
  body: string;

  @Column({
    type: 'enum',
    enum: SmsDeliveryStatus,
    default: SmsDeliveryStatus.QUEUED,
  })
  status: SmsDeliveryStatus;

  /** Provider message SID when using Twilio. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  providerId: string | null;

  /** Auth user id of the human who approved/sent (never auto-send without human). */
  @Column({ type: 'uuid', nullable: true })
  sentByUserId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
