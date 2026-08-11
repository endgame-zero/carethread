import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantDataSource } from '../common/decorators/tenant-datasource.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { TenantInterceptor } from '../database/tenant/tenant.interceptor';
import {
  ConsentSmsDto,
  DraftSmsDto,
  SendSmsDto,
} from './dto/engagement.dto';
import { EngagementService } from './engagement.service';

@Controller('engagement')
@UseGuards(RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(Role.HOSPITAL_ADMIN, Role.DOCTOR)
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @Get('caseload')
  caseload(@TenantDataSource() ds: DataSource) {
    return this.engagement.caseload(ds);
  }

  @Get('messages')
  messages(
    @TenantDataSource() ds: DataSource,
    @Query('patientId') patientId?: string,
  ) {
    return this.engagement.listMessages(ds, patientId);
  }

  @Get('audit')
  audit(@TenantDataSource() ds: DataSource) {
    return this.engagement.listAudit(ds);
  }

  @Post('consent/:patientId')
  consent(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Body() dto: ConsentSmsDto,
  ) {
    return this.engagement.recordConsent(
      ds,
      user,
      patientId,
      dto.source ?? 'staff_recorded',
    );
  }

  @Post('draft-sms')
  draft(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DraftSmsDto,
  ) {
    return this.engagement.draftSms(ds, user, dto);
  }

  @Post('sms')
  send(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendSmsDto,
  ) {
    return this.engagement.sendSms(ds, user, dto);
  }
}
