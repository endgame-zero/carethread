import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JourneyStatus } from '../../common/enums/journey-status.enum';

class JourneyStepDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  dayOffset: number;

  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(2000)
  description: string;

  @IsIn(['sms', 'in_person', 'self_care'])
  channel: 'sms' | 'in_person' | 'self_care';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  smsTemplate?: string;
}

export class GenerateJourneyDto {
  @IsUUID()
  patientId: string;

  @IsString()
  @MinLength(20)
  @MaxLength(4000)
  clientBrief: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  goalHint?: string;

  @IsOptional()
  @IsUUID()
  doctorId?: string;
}

export class CreateJourneyDto {
  @IsUUID()
  patientId: string;

  @IsOptional()
  @IsUUID()
  doctorId?: string;

  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  clientBrief: string;

  @IsString()
  @MaxLength(300)
  goal: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JourneyStepDto)
  steps: JourneyStepDto[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  generatedBy?: string;
}

export class UpdateJourneyDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  goal?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JourneyStepDto)
  steps?: JourneyStepDto[];

  @IsOptional()
  @IsEnum(JourneyStatus)
  status?: JourneyStatus;
}
