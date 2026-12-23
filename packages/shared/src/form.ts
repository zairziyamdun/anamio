import { isDate } from './clinic-time.js';

/** Условная логика и проверка ответов: одна реализация для фронта и бэка. */

export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'SCALE' | 'TEXT' | 'DATE';

export type ConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'INCLUDES'
  | 'GREATER_THAN'
  | 'LESS_THAN';

export type AnswerValue = string | number | string[];

export interface QuestionOption {
  value: string;
  ru: string;
  kk: string;
  /** «Нет», «ничего из перечисленного»: не сочетается с другими вариантами */
  negative?: boolean;
}

export interface QuestionCondition {
  sourceQuestionId: string;
  operator: ConditionOperator;
  value: string | number;
}

export interface FormQuestion {
  id: string;
  type: QuestionType;
  required: boolean;
  options: QuestionOption[];
  scaleMin: number | null;
  scaleMax: number | null;
  /** Вопрос виден, когда выполнены все условия */
  conditions: QuestionCondition[];
}

export type Answers = ReadonlyMap<string, AnswerValue>;

export const MAX_TEXT_LENGTH = 2000;

function matches({ operator, value }: QuestionCondition, answer: AnswerValue): boolean {
  switch (operator) {
    case 'EQUALS':
      return answer === value;
    case 'NOT_EQUALS':
      return answer !== value;
    case 'INCLUDES':
      return Array.isArray(answer) && answer.some((item) => item === value);
    case 'GREATER_THAN':
      return typeof answer === 'number' && typeof value === 'number' && answer > value;
    case 'LESS_THAN':
      return typeof answer === 'number' && typeof value === 'number' && answer < value;
  }
}

/**
 * Видимые вопросы в исходном порядке. Условие может ссылаться только на вопрос выше.
 * Ответ на скрытый вопрос не учитывается, поэтому цепочка условий скрывается целиком.
 */
export function visibleQuestions<Q extends FormQuestion>(questions: Q[], answers: Answers): Q[] {
  const visible = new Set<string>();
  return questions.filter((question) => {
    const shown = question.conditions.every((condition) => {
      const answer = answers.get(condition.sourceQuestionId);
      return (
        visible.has(condition.sourceQuestionId) &&
        answer !== undefined &&
        matches(condition, answer)
      );
    });
    if (shown) visible.add(question.id);
    return shown;
  });
}

/** Видимые обязательные вопросы без ответа. */
export function missingRequired<Q extends FormQuestion>(questions: Q[], answers: Answers): Q[] {
  return visibleQuestions(questions, answers).filter(
    (question) => question.required && !answers.has(question.id),
  );
}

export function isValidAnswer(question: FormQuestion, value: unknown): value is AnswerValue {
  const option = (item: unknown) => question.options.find((candidate) => candidate.value === item);
  switch (question.type) {
    case 'SINGLE_CHOICE':
      return option(value) !== undefined;
    case 'MULTIPLE_CHOICE': {
      if (!Array.isArray(value) || value.length === 0) return false;
      const chosen = value.map(option);
      return (
        chosen.every((item) => item !== undefined) &&
        new Set(value).size === value.length &&
        (value.length === 1 || !chosen.some((item) => item?.negative))
      );
    }
    case 'SCALE':
      return (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= (question.scaleMin ?? 0) &&
        value <= (question.scaleMax ?? 10)
      );
    case 'TEXT':
      return typeof value === 'string' && value.trim() !== '' && value.length <= MAX_TEXT_LENGTH;
    case 'DATE':
      return isDate(value);
  }
}
