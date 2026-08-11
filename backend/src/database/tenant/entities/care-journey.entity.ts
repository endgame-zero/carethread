import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { JourneyStatus } from '../../../common/enums/journey-status.enum';
import { Doctor } from './doctor.entity';
import { Patient } from './patient.entity';

export interface JourneyStep {
  dayOffset: number;
  title: string;
  description: string;
  channel: 'sms' | 'in_person' | 'self_care';
  smsTemplate?: string;
}

/**
 * AI-assisted personalized care / behavior-change plan for a patient
 * (between-visit engagement — Keep Rising–style journey builder).
 */
@Entity('care_journeys')
export class CareJourney {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  patientId: string;

  @ManyToOne(() => Patient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patientId' })
  patient: Patient;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  doctorId: string | null;

  @ManyToOne(() => Doctor, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'doctorId' })
  doctor: Doctor | null;

  @Column({ length: 200 })
  title: string;

  /** Free-text brief the advisor/clinician provided to the AI. */
  @Column({ type: 'text' })
  clientBrief: string;

  /** High-level goal (e.g. medication adherence, recovery milestones). */
  @Column({ length: 300 })
  goal: string;

  @Column({ type: 'jsonb', default: [] })
  steps: JourneyStep[];

  @Column({
    type: 'enum',
    enum: JourneyStatus,
    default: JourneyStatus.DRAFT,
  })
  status: JourneyStatus;

  /** When the active journey clock started (day 0). */
  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  /** Which model produced the draft (or "mock" when no API key). */
  @Column({ type: 'varchar', length: 80, nullable: true })
  generatedBy: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
