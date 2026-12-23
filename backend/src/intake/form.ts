import type { FormQuestion, QuestionCondition, QuestionOption } from '@anamio/shared';
import type { Prisma, QuestionTag } from '../generated/prisma/client';

export const QUESTIONS_INCLUDE = {
  orderBy: { position: 'asc' },
  include: { conditions: true },
} satisfies Prisma.TemplateVersion$questionsArgs;

type QuestionRow = Prisma.QuestionGetPayload<{ include: { conditions: true } }>;

export interface TemplateQuestion extends FormQuestion {
  tag: QuestionTag;
  textRu: string;
  textKk: string;
}

export function toFormQuestion(row: QuestionRow): TemplateQuestion {
  return {
    id: row.id,
    type: row.type,
    tag: row.tag,
    required: row.required,
    textRu: row.textRu,
    textKk: row.textKk,
    options: (row.options ?? []) as unknown as QuestionOption[],
    scaleMin: row.scaleMin,
    scaleMax: row.scaleMax,
    conditions: row.conditions.map((condition) => ({
      sourceQuestionId: condition.sourceQuestionId,
      operator: condition.operator,
      value: condition.value as QuestionCondition['value'],
    })),
  };
}
