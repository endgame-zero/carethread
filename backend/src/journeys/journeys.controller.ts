import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  CreateJourneyDto,
  GenerateJourneyDto,
  UpdateJourneyDto,
} from './dto/journey.dto';
import { JourneysService } from './journeys.service';

@Controller('journeys')
@UseGuards(RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(Role.HOSPITAL_ADMIN, Role.DOCTOR)
export class JourneysController {
  constructor(private readonly journeys: JourneysService) {}

  @Post('generate')
  generate(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GenerateJourneyDto,
  ) {
    return this.journeys.generate(ds, user, dto);
  }

  @Post()
  create(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateJourneyDto,
  ) {
    return this.journeys.create(ds, user, dto);
  }

  @Get()
  list(@TenantDataSource() ds: DataSource) {
    return this.journeys.list(ds);
  }

  @Get(':id')
  get(
    @TenantDataSource() ds: DataSource,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journeys.get(ds, id);
  }

  @Patch(':id')
  update(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJourneyDto,
  ) {
    return this.journeys.update(ds, user, id, dto);
  }

  @Post(':id/activate')
  activate(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journeys.activate(ds, user, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantDataSource() ds: DataSource,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journeys.remove(ds, user, id);
  }
}
