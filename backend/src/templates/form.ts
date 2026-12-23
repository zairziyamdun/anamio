import type { QuestionCondition, QuestionOption, TemplateQuestion } from '@anamio/shared';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client';

export const QUESTIONS_INCLUDE = {
  orderBy: { position: 'asc' },
  include: { conditions: true },
} satisfies Prisma.TemplateVersion$questionsArgs;

type QuestionRow = Prisma.QuestionGetPayload<{ include: { conditions: true } }>;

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

/** Копия вопросов для новой версии: новые id, условия указывают на копии. */
export function withNewIds(questions: TemplateQuestion[]): TemplateQuestion[] {
  const ids = new Map(questions.map(({ id }) => [id, randomUUID()]));
  const newId = (id: string) => {
    const found = ids.get(id);
    if (!found) throw new Error(`Нет вопроса ${id}`);
    return found;
  };
  return questions.map((question) => ({
    ...question,
    id: newId(question.id),
    conditions: question.conditions.map((condition) => ({
      ...condition,
      sourceQuestionId: newId(condition.sourceQuestionId),
    })),
  }));
}

/** Записывает вопросы версии. Порядок в списке — порядок в анкете. */
export async function insertQuestions(
  tx: Prisma.TransactionClient,
  versionId: string,
  questions: TemplateQuestion[],
): Promise<void> {
  await tx.question.createMany({
    data: questions.map((question, index) => ({
      id: question.id,
      versionId,
      position: index + 1,
      type: question.type,
      tag: question.tag,
      required: question.required,
      textRu: question.textRu,
      textKk: question.textKk,
      options: question.options.map((option) => ({ ...option })),
      scaleMin: question.scaleMin,
      scaleMax: question.scaleMax,
    })),
  });
  await tx.condition.createMany({
    data: questions.flatMap(({ id, conditions }) =>
      conditions.map(({ sourceQuestionId, operator, value }) => ({
        questionId: id,
        sourceQuestionId,
        operator,
        value,
      })),
    ),
  });
}
