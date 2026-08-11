import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, In, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { AppointmentStatus } from '../common/enums/appointment-status.enum';
import { JourneyStatus } from '../common/enums/journey-status.enum';
import {
  SmsDeliveryStatus,
  SmsDirection,
} from '../common/enums/sms-status.enum';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { AppConfig } from '../config/configuration';
import { AiService } from '../ai/ai.service';
import { AuditService } from '../audit/audit.service';
import { Appointment } from '../database/tenant/entities/appointment.entity';
import { CareJourney } from '../database/tenant/entities/care-journey.entity';
import { Patient } from '../database/tenant/entities/patient.entity';
import { SmsMessage } from '../database/tenant/entities/sms-message.entity';
import { DraftSmsDto, SendSmsDto } from './dto/engagement.dto';

@Injectable()
export class EngagementService {
  private readonly logger = new Logger(EngagementService.name);

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly ai: AiService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Caseload of patients who need between-visit attention:
   * upcoming appointments, active journeys, SMS consent, last outreach.
   */
  async caseload(ds: DataSource) {
    const patients = await ds.getRepository(Patient).find({
      where: { isActive: true },
      order: { fullName: 'ASC' },
    });

    const now = new Date();
    const in14 = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const upcoming = await ds.getRepository(Appointment).find({
      where: {
        status: AppointmentStatus.SCHEDULED,
        scheduledAt: MoreThanOrEqual(now),
      },
      order: { scheduledAt: 'ASC' },
    });

    const recentPast = await ds.getRepository(Appointment).find({
      where: {
        status: In([
          AppointmentStatus.COMPLETED,
          AppointmentStatus.SCHEDULED,
        ]),
        scheduledAt: LessThanOrEqual(now),
      },
      order: { scheduledAt: 'DESC' },
      take: 200,
    });

    const journeys = await ds.getRepository(CareJourney).find({
      where: { status: In([JourneyStatus.ACTIVE, JourneyStatus.DRAFT]) },
    });

    const lastMessages = await ds.getRepository(SmsMessage).find({
      order: { createdAt: 'DESC' },
      take: 500,
    });

    return patients.map((p) => {
      const nextAppt = upcoming.find((a) => a.patientId === p.id);
      const lastAppt = recentPast.find((a) => a.patientId === p.id);
      const activeJourney = journeys.find(
        (j) => j.patientId === p.id && j.status === JourneyStatus.ACTIVE,
      );
      const draftJourney = journeys.find(
        (j) => j.patientId === p.id && j.status === JourneyStatus.DRAFT,
      );
      const lastSms = lastMessages.find((m) => m.patientId === p.id);

      const daysSinceVisit = lastAppt
        ? Math.floor(
            (now.getTime() - new Date(lastAppt.scheduledAt).getTime()) /
              (24 * 60 * 60 * 1000),
          )
        : null;

      let attention: 'ok' | 'due' | 'overdue' | 'no_consent' = 'ok';
      if (!p.smsConsentAt) attention = 'no_consent';
      else if (activeJourney && daysSinceVisit !== null && daysSinceVisit >= 5)
        attention = 'overdue';
      else if (
        nextAppt &&
        new Date(nextAppt.scheduledAt) <= in14 &&
        (!lastSms ||
          now.getTime() - new Date(lastSms.createdAt).getTime() >
            3 * 24 * 60 * 60 * 1000)
      )
        attention = 'due';

      return {
        patientId: p.id,
        patientName: p.fullName,
        phone: p.phone,
        smsConsentAt: p.smsConsentAt,
        nextAppointmentAt: nextAppt?.scheduledAt ?? null,
        lastAppointmentAt: lastAppt?.scheduledAt ?? null,
        daysSinceVisit,
        activeJourney: activeJourney
          ? {
              id: activeJourney.id,
              title: activeJourney.title,
              goal: activeJourney.goal,
              startedAt: activeJourney.startedAt,
              stepCount: activeJourney.steps?.length ?? 0,
            }
          : null,
        draftJourneyId: draftJourney?.id ?? null,
        lastSmsAt: lastSms?.createdAt ?? null,
        lastSmsStatus: lastSms?.status ?? null,
        attention,
      };
    });
  }

  async recordConsent(
    ds: DataSource,
    user: AuthenticatedUser,
    patientId: string,
    source = 'staff_recorded',
  ) {
    const patient = await ds.getRepository(Patient).findOne({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');
    if (!patient.phone) {
      throw new BadRequestException(
        'Patient needs a phone number before SMS consent can be recorded.',
      );
    }

    patient.smsConsentAt = new Date();
    patient.smsConsentSource = source;
    await ds.getRepository(Patient).save(patient);

    await this.audit.log(ds, {
      action: 'sms.consent',
      actor: user,
      patientId,
      resourceType: 'patient',
      resourceId: patientId,
      metadata: { source },
    });

    return {
      patientId: patient.id,
      smsConsentAt: patient.smsConsentAt,
      smsConsentSource: patient.smsConsentSource,
    };
  }

  async draftSms(ds: DataSource, user: AuthenticatedUser, dto: DraftSmsDto) {
    const patient = await ds.getRepository(Patient).findOne({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    let goal = 'staying connected between visits';
    let stepTitle = dto.stepTitle;
    let stepDescription: string | undefined;

    if (dto.journeyId) {
      const journey = await ds.getRepository(CareJourney).findOne({
        where: { id: dto.journeyId },
      });
      if (journey) {
        goal = journey.goal;
        if (!stepTitle && journey.steps?.length) {
          const day = journey.startedAt
            ? Math.floor(
                (Date.now() - new Date(journey.startedAt).getTime()) /
                  (24 * 60 * 60 * 1000),
              )
            : 0;
          const step =
            [...journey.steps]
              .filter((s) => s.dayOffset <= day)
              .sort((a, b) => b.dayOffset - a.dayOffset)[0] ?? journey.steps[0];
          stepTitle = step.title;
          stepDescription = step.description;
          if (step.smsTemplate) {
            await this.audit.log(ds, {
              action: 'sms.draft',
              actor: user,
              patientId: patient.id,
              resourceType: 'sms',
              metadata: { source: 'journey_template' },
            });
            return {
              body: step.smsTemplate,
              generatedBy: 'journey_template',
              patientId: patient.id,
              patientName: patient.fullName,
              requiresHumanApproval: true,
            };
          }
        }
      }
    }

    const drafted = await this.ai.draftCheckInSms({
      patientName: patient.fullName,
      goal,
      stepTitle,
      stepDescription,
    });

    await this.audit.log(ds, {
      action: 'sms.draft',
      actor: user,
      patientId: patient.id,
      resourceType: 'sms',
      metadata: { generatedBy: drafted.generatedBy },
    });

    return {
      ...drafted,
      patientId: patient.id,
      patientName: patient.fullName,
      requiresHumanApproval: true,
    };
  }

  async sendSms(ds: DataSource, user: AuthenticatedUser, dto: SendSmsDto) {
    const patient = await ds.getRepository(Patient).findOne({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');
    if (!patient.phone) {
      throw new BadRequestException('Patient has no phone number on file.');
    }
    if (!patient.smsConsentAt) {
      throw new BadRequestException(
        'SMS consent is required before sending. Record consent first.',
      );
    }

    if (dto.journeyId) {
      const journey = await ds.getRepository(CareJourney).findOne({
        where: { id: dto.journeyId },
      });
      if (!journey) throw new NotFoundException('Journey not found');
    }

    const delivery = await this.dispatchSms(patient.phone, dto.body);

    const saved = await ds.getRepository(SmsMessage).save(
      ds.getRepository(SmsMessage).create({
        patientId: patient.id,
        journeyId: dto.journeyId ?? null,
        direction: SmsDirection.OUTBOUND,
        toPhone: patient.phone,
        body: dto.body,
        status: delivery.status,
        providerId: delivery.providerId,
        sentByUserId: user.userId,
      }),
    );

    await this.audit.log(ds, {
      action: 'sms.send',
      actor: user,
      patientId: patient.id,
      resourceType: 'sms_message',
      resourceId: saved.id,
      metadata: {
        status: saved.status,
        // Never log full body in audit — length only
        bodyLength: dto.body.length,
      },
    });

    return {
      id: saved.id,
      patientId: saved.patientId,
      patientName: patient.fullName,
      toPhone: saved.toPhone,
      body: saved.body,
      status: saved.status,
      providerId: saved.providerId,
      createdAt: saved.createdAt,
      journeyId: saved.journeyId,
    };
  }

  async listMessages(ds: DataSource, patientId?: string) {
    const where = patientId ? { patientId } : {};
    const rows = await ds.getRepository(SmsMessage).find({
      where,
      relations: ['patient'],
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return rows.map((m) => ({
      id: m.id,
      patientId: m.patientId,
      patientName: m.patient?.fullName ?? null,
      journeyId: m.journeyId,
      direction: m.direction,
      toPhone: m.toPhone,
      body: m.body,
      status: m.status,
      providerId: m.providerId,
      createdAt: m.createdAt,
    }));
  }

  async listAudit(ds: DataSource) {
    return this.audit.list(ds, 80);
  }

  private async dispatchSms(
    to: string,
    body: string,
  ): Promise<{ status: SmsDeliveryStatus; providerId: string | null }> {
    const provider = this.config.get('sms.provider', { infer: true });
    const sid = this.config.get('sms.twilioAccountSid', { infer: true });
    const token = this.config.get('sms.twilioAuthToken', { infer: true });
    const from = this.config.get('sms.twilioFromNumber', { infer: true });

    if (provider !== 'twilio' || !sid || !token || !from) {
      this.logger.log(`[SMS MOCK] to=${to} body=${body}`);
      return { status: SmsDeliveryStatus.MOCKED, providerId: `mock_${Date.now()}` };
    }

    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const params = new URLSearchParams({ To: to, From: from, Body: body });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      },
    );

    if (!res.ok) {
      const err = await res.text();
      this.logger.error(`Twilio send failed: ${err}`);
      return { status: SmsDeliveryStatus.FAILED, providerId: null };
    }

    const data = (await res.json()) as { sid?: string };
    return {
      status: SmsDeliveryStatus.SENT,
      providerId: data.sid ?? null,
    };
  }
}
