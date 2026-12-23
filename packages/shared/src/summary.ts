import { type Answers, type AnswerValue, visibleQuestions } from './form.js';
import type { QuestionTag, TemplateQuestion } from './template.js';

/** Сводка для врача. Одна реализация: её показывает и кабинет, и демо на главной. */

export interface SummaryItem {
  questionId: string;
  tag: QuestionTag;
  textRu: string;
  textKk: string;
  /** null — не указано */
  valueRu: string | null;
  valueKk: string | null;
}

/**
 * REPORTED — пациент что-то указал, нужно внимание врача;
 * DENIED — на все вопросы ответил «нет»;
 * NOT_STATED — ответа нет, и это не значит «нет».
 */
export const ALERT_STATES = ['REPORTED', 'DENIED', 'NOT_STATED'] as const;
export type AlertState = (typeof ALERT_STATES)[number];

export interface IntakeSummary {
  allergy: AlertState;
  medication: AlertState;
  items: SummaryItem[];
}

function isNegative(question: TemplateQuestion, value: AnswerValue): boolean {
  const chosen = Array.isArray(value) ? value : [value];
  return chosen.every(
    (item) => question.options.find((option) => option.value === item)?.negative === true,
  );
}

/** Всё, что не явное «нет», — повод для предупреждения: лишнее безопаснее пропущенного. */
function alertState(questions: TemplateQuestion[], answers: Answers, tag: QuestionTag): AlertState {
  const answered = questions.flatMap((question) => {
    const value = question.tag === tag ? answers.get(question.id) : undefined;
    return value === undefined ? [] : [{ question, value }];
  });
  if (answered.length === 0) return 'NOT_STATED';
  return answered.every(({ question, value }) => isNegative(question, value))
    ? 'DENIED'
    : 'REPORTED';
}

function display(question: TemplateQuestion, value: AnswerValue, locale: 'ru' | 'kk'): string {
  if (typeof value === 'number') {
    return question.scaleMax === null ? String(value) : `${value} / ${question.scaleMax}`;
  }
  if (question.type === 'DATE') return String(value).split('-').reverse().join('.');
  const label = (item: string) =>
    question.options.find((option) => option.value === item)?.[locale] ?? item;
  return Array.isArray(value) ? value.map(label).join(', ') : label(value);
}

export function buildSummary(questions: TemplateQuestion[], answers: Answers): IntakeSummary {
  const visible = visibleQuestions(questions, answers);
  return {
    allergy: alertState(visible, answers, 'ALLERGY'),
    medication: alertState(visible, answers, 'MEDICATION'),
    items: visible.map((question) => {
      const value = answers.get(question.id);
      return {
        questionId: question.id,
        tag: question.tag,
        textRu: question.textRu,
        textKk: question.textKk,
        valueRu: value === undefined ? null : display(question, value, 'ru'),
        valueKk: value === undefined ? null : display(question, value, 'kk'),
      };
    }),
  };
}
