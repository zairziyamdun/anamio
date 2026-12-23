import { MAX_QUESTIONS } from '@anamio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { QuestionTag, Specialty, TemplateVersionStatus } from '../generated/prisma/client';
import { QuestionDto } from './question.dto';

export class VersionInfoDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  number: number;

  @ApiProperty()
  titleRu: string;

  @ApiProperty()
  titleKk: string;

  @ApiProperty()
  questionCount: number;

  @ApiProperty({ type: Date, nullable: true })
  publishedAt: Date | null;

  @ApiProperty()
  updatedAt: Date;
}

export class TemplateDto {
  @ApiProperty({ enum: Specialty, enumName: 'Specialty' })
  specialty: Specialty;

  @ApiProperty({ type: VersionInfoDto, nullable: true, description: 'Её получают пациенты' })
  published: VersionInfoDto | null;

  @ApiProperty({ type: VersionInfoDto, nullable: true })
  draft: VersionInfoDto | null;
}

export class SpecialtyParamDto {
  @ApiProperty({ enum: Specialty, enumName: 'Specialty' })
  @IsEnum(Specialty)
  specialty: Specialty;
}

export class CreateDraftDto {
  @ApiProperty({ description: 'true — пустой черновик, false — копия опубликованной версии' })
  @IsBoolean()
  empty: boolean;
}

export class TemplateQuestionDto extends QuestionDto {
  @ApiProperty({ enum: QuestionTag, enumName: 'QuestionTag' })
  @IsEnum(QuestionTag)
  tag: QuestionTag;
}

export class DraftRevisionDto {
  @ApiProperty({
    format: 'date-time',
    description: 'updatedAt версии, которую видел редактор: чужие правки не затираем',
  })
  @IsISO8601({ strict: true })
  updatedAt: string;
}

export class SaveDraftDto extends DraftRevisionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  titleRu: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  titleKk: string;

  @ApiProperty({ type: [TemplateQuestionDto] })
  @IsArray()
  @ArrayMaxSize(MAX_QUESTIONS)
  @ValidateNested({ each: true })
  @Type(() => TemplateQuestionDto)
  questions: TemplateQuestionDto[];
}

export class TemplateVersionDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: Specialty, enumName: 'Specialty' })
  specialty: Specialty;

  @ApiProperty()
  number: number;

  @ApiProperty({ enum: TemplateVersionStatus, enumName: 'TemplateVersionStatus' })
  status: TemplateVersionStatus;

  @ApiProperty()
  titleRu: string;

  @ApiProperty()
  titleKk: string;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ type: [TemplateQuestionDto] })
  questions: TemplateQuestionDto[];
}
