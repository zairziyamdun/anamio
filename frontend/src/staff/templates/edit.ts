import {
  conditionOperators,
  isChoice,
  type QuestionCondition,
  type QuestionOption,
  type QuestionType,
  type TemplateQuestion,
} from '@anamio/shared';

/** Правки черновика — чистые функции: возвращают новый список и не меняют прежний. */

export const newOption = (): QuestionOption => ({
  value: crypto.randomUUID().slice(0, 8),
  ru: '',
  kk: '',
});

export const newQuestion = (): TemplateQuestion => ({
  id: crypto.randomUUID(),
  type: 'SINGLE_CHOICE',
  tag: 'COMPLAINT',
  required: false,
  textRu: '',
  textKk: '',
  options: [newOption(), newOption()],
  scaleMin: null,
  scaleMax: null,
  conditions: [],
});

/** При смене типа оставляем только то, что новому типу подходит. */
export function changeType(question: TemplateQuestion, type: QuestionType): TemplateQuestion {
  const scale = type === 'SCALE';
  return {
    ...question,
    type,
    options: !isChoice(type)
      ? []
      : question.options.length > 0
        ? question.options
        : [newOption(), newOption()],
    scaleMin: scale ? (question.scaleMin ?? 0) : null,
    scaleMax: scale ? (question.scaleMax ?? 10) : null,
  };
}

export function moveQuestion(
  questions: TemplateQuestion[],
  index: number,
  step: -1 | 1,
): TemplateQuestion[] {
  const moved = [...questions];
  const [question] = moved.splice(index, 1);
  if (question) moved.splice(index + step, 0, question);
  return moved;
}

/** Удаляет вопрос и условия, которые на него ссылаются. */
export const removeQuestion = (questions: TemplateQuestion[], id: string): TemplateQuestion[] =>
  questions
    .filter((question) => question.id !== id)
    .map((question) => ({
      ...question,
      conditions: question.conditions.filter((condition) => condition.sourceQuestionId !== id),
    }));

/** Условие с первым подходящим сравнением и ответом. */
export function conditionOn(source: TemplateQuestion): QuestionCondition {
  return {
    sourceQuestionId: source.id,
    operator: conditionOperators(source.type)[0] ?? 'EQUALS',
    value: isChoice(source.type) ? (source.options[0]?.value ?? '') : (source.scaleMin ?? 0),
  };
}
