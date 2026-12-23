import type { AnswerValue, Locale } from '@anamio/shared';
import { ApiProperty } from '@nestjs/swagger';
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
import { QuestionDto } from '../templates/question.dto';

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
