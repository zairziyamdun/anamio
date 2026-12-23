import type { ConditionOperator, FormQuestion, QuestionCondition, QuestionType } from './form.js';

/** Правила конструктора: какой шаблон можно опубликовать. Одни и те же для фронта и бэка. */

export type QuestionTag = 'COMPLAINT' | 'HISTORY' | 'ALLERGY' | 'MEDICATION' | 'OTHER';

export interface TemplateQuestion extends FormQuestion {
  tag: QuestionTag;
  textRu: string;
  textKk: string;
}

export interface TemplateContent {
  titleRu: string;
  titleKk: string;
  questions: TemplateQuestion[];
}

export const MAX_QUESTIONS = 100;
export const MAX_OPTIONS = 30;
/** Шаги шкалы — кнопки на экране телефона, поэтому их немного */
export const MAX_SCALE_STEPS = 10;

export type TemplateProblemCode =
  | 'TITLE_MISSING'
  | 'NO_ALLERGY'
  | 'NO_MEDICATION'
  | 'TEXT_MISSING'
  | 'TOO_FEW_OPTIONS'
  | 'OPTION_TEXT_MISSING'
  | 'OPTION_DUPLICATE'
  | 'SCALE_INVALID'
  | 'CONDITION_INVALID';

export interface TemplateProblem {
  code: TemplateProblemCode;
  /** Нет — проблема всего шаблона */
  questionId?: string;
}

const OPERATORS: Record<QuestionType, readonly ConditionOperator[]> = {
  SINGLE_CHOICE: ['EQUALS', 'NOT_EQUALS'],
  MULTIPLE_CHOICE: ['INCLUDES'],
  SCALE: ['GREATER_THAN', 'LESS_THAN', 'EQUALS', 'NOT_EQUALS'],
  TEXT: [],
  DATE: [],
};

/** Какие условия можно поставить на ответ. Пусто — от вопроса зависеть нельзя. */
export const conditionOperators = (type: QuestionType): readonly ConditionOperator[] =>
  OPERATORS[type];

export const isChoice = (type: QuestionType): boolean =>
  type === 'SINGLE_CHOICE' || type === 'MULTIPLE_CHOICE';

const blank = (text: string) => text.trim() === '';

function isValidCondition(condition: QuestionCondition, above: TemplateQuestion[]): boolean {
  const source = above.find((question) => question.id === condition.sourceQuestionId);
  if (!source || !OPERATORS[source.type].includes(condition.operator)) return false;
  const { value } = condition;
  if (isChoice(source.type)) return source.options.some((option) => option.value === value);
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= (source.scaleMin ?? 0) &&
    value <= (source.scaleMax ?? 0)
  );
}

function questionProblems(
  question: TemplateQuestion,
  above: TemplateQuestion[],
): TemplateProblemCode[] {
  const problems: TemplateProblemCode[] = [];
  const { options, scaleMin, scaleMax } = question;
  if (blank(question.textRu) || blank(question.textKk)) problems.push('TEXT_MISSING');
  if (isChoice(question.type)) {
    if (options.length < 2) problems.push('TOO_FEW_OPTIONS');
    if (options.some(({ ru, kk }) => blank(ru) || blank(kk))) problems.push('OPTION_TEXT_MISSING');
    if (new Set(options.map(({ value }) => value)).size !== options.length) {
      problems.push('OPTION_DUPLICATE');
    }
  }
  if (
    question.type === 'SCALE' &&
    (scaleMin === null ||
      scaleMax === null ||
      scaleMin < 0 ||
      scaleMax <= scaleMin ||
      scaleMax - scaleMin > MAX_SCALE_STEPS)
  ) {
    problems.push('SCALE_INVALID');
  }
  if (!question.conditions.every((condition) => isValidCondition(condition, above))) {
    problems.push('CONDITION_INVALID');
  }
  return problems;
}

/** Что мешает опубликовать шаблон. Пусто — можно публиковать. */
export function templateProblems({
  titleRu,
  titleKk,
  questions,
}: TemplateContent): TemplateProblem[] {
  const problems: TemplateProblem[] = [];
  if (blank(titleRu) || blank(titleKk)) problems.push({ code: 'TITLE_MISSING' });
  // Про аллергию и препараты спрашиваем каждого, а не только при каком-то ответе
  const askedAlways = (tag: QuestionTag) =>
    questions.some((question) => question.tag === tag && question.conditions.length === 0);
  if (!askedAlways('ALLERGY')) problems.push({ code: 'NO_ALLERGY' });
  if (!askedAlways('MEDICATION')) problems.push({ code: 'NO_MEDICATION' });
  questions.forEach((question, index) => {
    for (const code of questionProblems(question, questions.slice(0, index))) {
      problems.push({ code, questionId: question.id });
    }
  });
  return problems;
}
