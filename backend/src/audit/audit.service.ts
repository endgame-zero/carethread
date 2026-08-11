import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PhiAuditLog } from '../database/tenant/entities/phi-audit-log.entity';

@Injectable()
export class AuditService {
  async log(
    ds: DataSource,
    input: {
      action: string;
      actor?: AuthenticatedUser | null;
      patientId?: string | null;
      resourceType?: string | null;
      resourceId?: string | null;
      metadata?: Record<string, unknown> | null;
    },
  ): Promise<void> {
    const repo = ds.getRepository(PhiAuditLog);
    await repo.save(
      repo.create({
        action: input.action,
        actorUserId: input.actor?.userId ?? null,
        actorRole: input.actor?.role ?? null,
        patientId: input.patientId ?? null,
        resourceType: input.resourceType ?? null,
        resourceId: input.resourceId ?? null,
        metadata: input.metadata ?? null,
      }),
    );
  }

  async list(ds: DataSource, limit = 50) {
    return ds.getRepository(PhiAuditLog).find({
      order: { createdAt: 'DESC' },
      take: Math.min(limit, 200),
    });
  }
}
