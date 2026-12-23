import { type ConditionOperator, MAX_OPTIONS } from '@anamio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsStringOrNumber } from '../common.dto';
import { ConditionOperator as Operators, QuestionType } from '../generated/prisma/client';

export class QuestionOptionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  value: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  ru: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  kk: string;

  @ApiPropertyOptional({ description: '«Нет»: не сочетается с другими вариантами' })
  @IsOptional()
  @IsBoolean()
  negative?: boolean;
}

export class QuestionConditionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  sourceQuestionId: string;

  @ApiProperty({ enum: Operators, enumName: 'ConditionOperator' })
  @IsEnum(Operators)
  operator: ConditionOperator;

  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'number' }] })
  @IsStringOrNumber()
  value: string | number;
}

/** Вопрос в том виде, в каком его получает пациент. */
export class QuestionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id: string;

  @ApiProperty({ enum: QuestionType, enumName: 'QuestionType' })
  @IsEnum(QuestionType)
  type: QuestionType;

  @ApiProperty()
  @IsBoolean()
  required: boolean;

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  textRu: string;

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  textKk: string;

  @ApiProperty({ type: [QuestionOptionDto] })
  @IsArray()
  @ArrayMaxSize(MAX_OPTIONS)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options: QuestionOptionDto[];

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((question: QuestionDto) => question.scaleMin !== null)
  @IsInt()
  scaleMin: number | null;

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((question: QuestionDto) => question.scaleMax !== null)
  @IsInt()
  scaleMax: number | null;

  @ApiProperty({ type: [QuestionConditionDto] })
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => QuestionConditionDto)
  conditions: QuestionConditionDto[];
}
