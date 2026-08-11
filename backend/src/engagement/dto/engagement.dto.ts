import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SendSmsDto {
  @IsUUID()
  patientId: string;

  @IsString()
  @MinLength(1)
  @MaxLength(480)
  body: string;

  @IsOptional()
  @IsUUID()
  journeyId?: string;
}

export class DraftSmsDto {
  @IsUUID()
  patientId: string;

  @IsOptional()
  @IsUUID()
  journeyId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  stepTitle?: string;
}

export class ConsentSmsDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;
}
