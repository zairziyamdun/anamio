import type { AnswerValue, ConditionOperator, Locale } from '@anamio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsDefined,
  IsIn,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { LOCALES } from '@anamio/shared';
import { QuestionType } from '../generated/prisma/client';

const ANSWER_SCHEMA = [
  { type: 'string' },
  { type: 'number' },
  { type: 'array', items: { type: 'string' } },
];

export class LinkDto {
  @ApiProperty({ description: 'Токен из ссылки на анкету' })
  @IsString()
  @Matches(/^[\da-f]{32}$/)
  token: string;
}

export class VerifyCodeDto extends LinkDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/)
  code: string;
}

export class IntakeSessionDto {
  @ApiProperty({ format: 'uuid' })
  intakeId: string;
}

export class AnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  questionId: string;

  @ApiProperty({ oneOf: ANSWER_SCHEMA, nullable: true, description: 'null — ответ стёрт' })
  @ValidateIf((answer: AnswerDto) => answer.value !== null)
  @IsDefined()
  value: AnswerValue | null;
}

export class ConsentDto {
  @ApiProperty({ enum: LOCALES, enumName: 'Locale' })
  @IsIn(LOCALES)
  locale: Locale;
}

export class SaveAnswersDto extends ConsentDto {
  @ApiProperty({ type: [AnswerDto] })
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  @ArrayMaxSize(200)
  answers: AnswerDto[];
}

export class SubmitDto extends SaveAnswersDto {
  @ApiProperty({ format: 'uuid', description: 'Ключ попытки: повтор с ним не создаёт дубль' })
  @IsUUID()
  submissionKey: string;
}

export class SubmittedDto {
  @ApiProperty()
  submittedAt: Date;
}

export class QuestionOptionDto {
  @ApiProperty()
  value: string;

  @ApiProperty()
  ru: string;

  @ApiProperty()
  kk: string;

  @ApiPropertyOptional({ description: 'Не сочетается с другими вариантами' })
  negative?: boolean;
}

export class QuestionConditionDto {
  @ApiProperty({ format: 'uuid' })
  sourceQuestionId: string;

  @ApiProperty({ enum: ['EQUALS', 'NOT_EQUALS', 'INCLUDES', 'GREATER_THAN', 'LESS_THAN'] })
  operator: ConditionOperator;

  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'number' }] })
  value: string | number;
}

export class QuestionDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: QuestionType, enumName: 'QuestionType' })
  type: QuestionType;

  @ApiProperty()
  required: boolean;

  @ApiProperty()
  textRu: string;

  @ApiProperty()
  textKk: string;

  @ApiProperty({ type: [QuestionOptionDto] })
  options: QuestionOptionDto[];

  @ApiProperty({ type: Number, nullable: true })
  scaleMin: number | null;

  @ApiProperty({ type: Number, nullable: true })
  scaleMax: number | null;

  @ApiProperty({ type: [QuestionConditionDto] })
  conditions: QuestionConditionDto[];
}

export class IntakeFormDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  titleRu: string;

  @ApiProperty()
  titleKk: string;

  @ApiProperty()
  doctorName: string;

  @ApiProperty()
  startsAt: Date;

  @ApiProperty({ enum: LOCALES, enumName: 'Locale' })
  locale: Locale;

  @ApiProperty({ type: Date, nullable: true })
  consentAt: Date | null;

  @ApiProperty({ type: [QuestionDto] })
  questions: QuestionDto[];

  @ApiProperty({ type: [AnswerDto] })
  answers: AnswerDto[];
}
