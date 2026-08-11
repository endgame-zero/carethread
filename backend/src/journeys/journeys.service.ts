import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JourneyStatus } from '../common/enums/journey-status.enum';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { AiService } from '../ai/ai.service';
import { AuditService } from '../audit/audit.service';
import {
  CareJourney,
  JourneyStep,
} from '../database/tenant/entities/care-journey.entity';
import { Doctor } from '../database/tenant/entities/doctor.entity';
import { Patient } from '../database/tenant/entities/patient.entity';
import {
  CreateJourneyDto,
  GenerateJourneyDto,
  UpdateJourneyDto,
} from './dto/journey.dto';

@Injectable()
export class JourneysService {
  constructor(
    private readonly ai: AiService,
    private readonly audit: AuditService,
  ) {}

  private repo(ds: DataSource) {
    return ds.getRepository(CareJourney);
  }

  async generate(
    ds: DataSource,
    user: AuthenticatedUser,
    dto: GenerateJourneyDto,
  ) {
    const patient = await ds.getRepository(Patient).findOne({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    let specialization: string | undefined;
    if (dto.doctorId) {
      const doctor = await ds.getRepository(Doctor).findOne({
        where: { id: dto.doctorId },
      });
      specialization = doctor?.specialization;
    }

    const generated = await this.ai.generateCareJourney({
      patientName: patient.fullName,
      clientBrief: dto.clientBrief,
      goalHint: dto.goalHint,
      specialization,
    });

    await this.audit.log(ds, {
      action: 'journey.generate',
      actor: user,
      patientId: patient.id,
      resourceType: 'care_journey',
      metadata: { generatedBy: generated.generatedBy },
    });

    return {
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: dto.doctorId ?? null,
      clientBrief: dto.clientBrief,
      ...generated,
    };
  }

  async create(ds: DataSource, user: AuthenticatedUser, dto: CreateJourneyDto) {
    const patient = await ds.getRepository(Patient).findOne({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const journey = await this.repo(ds).save(
      this.repo(ds).create({
        patientId: dto.patientId,
        doctorId: dto.doctorId ?? null,
        title: dto.title,
        clientBrief: dto.clientBrief,
        goal: dto.goal,
        steps: dto.steps as JourneyStep[],
        status: JourneyStatus.DRAFT,
        generatedBy: dto.generatedBy ?? null,
        startedAt: null,
      }),
    );

    await this.audit.log(ds, {
      action: 'journey.create',
      actor: user,
      patientId: dto.patientId,
      resourceType: 'care_journey',
      resourceId: journey.id,
    });

    return this.toDto(ds, journey.id);
  }

  async list(ds: DataSource) {
    const rows = await this.repo(ds).find({
      relations: ['patient', 'doctor'],
      order: { updatedAt: 'DESC' },
    });
    return rows.map((j) => this.mapRow(j));
  }

  async get(ds: DataSource, id: string) {
    return this.toDto(ds, id);
  }

  async update(
    ds: DataSource,
    user: AuthenticatedUser,
    id: string,
    dto: UpdateJourneyDto,
  ) {
    const journey = await this.repo(ds).findOne({ where: { id } });
    if (!journey) throw new NotFoundException('Journey not found');

    if (dto.title !== undefined) journey.title = dto.title;
    if (dto.goal !== undefined) journey.goal = dto.goal;
    if (dto.steps !== undefined) journey.steps = dto.steps as JourneyStep[];
    if (dto.status !== undefined) {
      if (
        dto.status === JourneyStatus.ACTIVE &&
        journey.status !== JourneyStatus.ACTIVE
      ) {
        journey.startedAt = new Date();
      }
      journey.status = dto.status;
    }

    await this.repo(ds).save(journey);
    await this.audit.log(ds, {
      action: 'journey.update',
      actor: user,
      patientId: journey.patientId,
      resourceType: 'care_journey',
      resourceId: journey.id,
      metadata: { status: journey.status },
    });
    return this.toDto(ds, id);
  }

  async activate(ds: DataSource, user: AuthenticatedUser, id: string) {
    return this.update(ds, user, id, { status: JourneyStatus.ACTIVE });
  }

  async remove(ds: DataSource, user: AuthenticatedUser, id: string) {
    const journey = await this.repo(ds).findOne({ where: { id } });
    if (!journey) throw new NotFoundException('Journey not found');
    await this.repo(ds).remove(journey);
    await this.audit.log(ds, {
      action: 'journey.delete',
      actor: user,
      patientId: journey.patientId,
      resourceType: 'care_journey',
      resourceId: id,
    });
  }

  private async toDto(ds: DataSource, id: string) {
    const journey = await this.repo(ds).findOne({
      where: { id },
      relations: ['patient', 'doctor'],
    });
    if (!journey) throw new NotFoundException('Journey not found');
    return this.mapRow(journey);
  }

  private mapRow(j: CareJourney) {
    return {
      id: j.id,
      title: j.title,
      goal: j.goal,
      clientBrief: j.clientBrief,
      status: j.status,
      steps: j.steps ?? [],
      generatedBy: j.generatedBy,
      startedAt: j.startedAt,
      createdAt: j.createdAt,
      updatedAt: j.updatedAt,
      patientId: j.patientId,
      patientName: j.patient?.fullName ?? null,
      doctorId: j.doctorId,
      doctorName: j.doctor?.fullName ?? null,
    };
  }
}
