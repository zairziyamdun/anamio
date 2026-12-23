import {
  type AnswerValue,
  buildSummary,
  clinicDate,
  type IntakeSummary,
  type TemplateQuestion,
} from '@anamio/shared';
import { currentLocale } from '../i18n/use-locale';
import type { DraftStore, IntakeForm } from '../patient/draft-store';
import type { IntakeApi } from '../patient/intake-api';
import { IntakeSession } from '../patient/intake-session';

/** Демо без сервера: настоящий код анкеты, но ответы остаются в памяти страницы. */

const base = { required: true, options: [], scaleMin: null, scaleMax: null, conditions: [] };
const YES_NO = [
  { value: 'yes', ru: 'Да', kk: 'Иә' },
  { value: 'no', ru: 'Нет', kk: 'Жоқ', negative: true },
  { value: 'unknown', ru: 'Не знаю', kk: 'Білмеймін' },
];

export const ALLERGY: TemplateQuestion = {
  ...base,
  id: 'allergy',
  type: 'SINGLE_CHOICE',
  tag: 'ALLERGY',
  textRu: 'Есть ли у вас аллергия?',
  textKk: 'Аллергияңыз бар ма?',
  options: YES_NO,
};

export const ALLERGY_DETAILS: TemplateQuestion = {
  ...base,
  id: 'allergyDetails',
  type: 'TEXT',
  tag: 'ALLERGY',
  textRu: 'На что аллергия и как она проявляется?',
  textKk: 'Неге аллергияңыз бар және ол қалай білінеді?',
  conditions: [{ sourceQuestionId: 'allergy', operator: 'EQUALS', value: 'yes' }],
};

export const DEMO_QUESTIONS: TemplateQuestion[] = [
  {
    ...base,
    id: 'complaint',
    type: 'TEXT',
    tag: 'COMPLAINT',
    textRu: 'Что вас беспокоит?',
    textKk: 'Сізді не мазалайды?',
  },
  {
    ...base,
    id: 'since',
    type: 'SINGLE_CHOICE',
    tag: 'COMPLAINT',
    required: false,
    textRu: 'Как давно это началось?',
    textKk: 'Бұл қашан басталды?',
    options: [
      { value: 'days', ru: 'Несколько дней назад', kk: 'Бірнеше күн бұрын' },
      { value: 'weeks', ru: 'Несколько недель назад', kk: 'Бірнеше апта бұрын' },
      { value: 'months', ru: 'Больше месяца назад', kk: 'Бір айдан астам уақыт бұрын' },
    ],
  },
  {
    ...base,
    id: 'severity',
    type: 'SCALE',
    tag: 'COMPLAINT',
    textRu: 'Насколько сильно это беспокоит? 0 — не беспокоит, 10 — невыносимо',
    textKk: 'Бұл қаншалықты қатты мазалайды? 0 — мазаламайды, 10 — төзгісіз',
    scaleMin: 0,
    scaleMax: 10,
  },
  ALLERGY,
  ALLERGY_DETAILS,
  {
    ...base,
    id: 'medication',
    type: 'SINGLE_CHOICE',
    tag: 'MEDICATION',
    textRu: 'Принимаете ли вы сейчас лекарства?',
    textKk: 'Қазір дәрі қабылдап жүрсіз бе?',
    options: YES_NO,
  },
  {
    ...base,
    id: 'medicationDetails',
    type: 'TEXT',
    tag: 'MEDICATION',
    textRu: 'Какие лекарства и в какой дозе?',
    textKk: 'Қандай дәрілер және қандай мөлшерде?',
    conditions: [{ sourceQuestionId: 'medication', operator: 'EQUALS', value: 'yes' }],
  },
];

/** Завтра в 10:00 по времени клиники. */
export const demoVisit = (): string => {
  const tomorrow = clinicDate(new Date(Date.now() + 24 * 60 * 60 * 1000));
  return new Date(`${tomorrow}T10:00:00+05:00`).toISOString();
};

const text = (ru: string, kk: string) => ({ ru, kk });

/** Ответы вымышленного пациента. */
export const EXAMPLE = {
  allergyDetails: text('Пенициллин, появляется сыпь', 'Пенициллин, бөртпе шығады'),
  complaint: text('Кашель, по ночам сильнее', 'Жөтел, түнде күшейеді'),
};

export function exampleSummary(): IntakeSummary {
  const inLocale = (locale: 'ru' | 'kk') =>
    buildSummary(
      DEMO_QUESTIONS,
      new Map<string, AnswerValue>([
        ['complaint', EXAMPLE.complaint[locale]],
        ['since', 'weeks'],
        ['severity', 4],
        ['allergy', 'yes'],
        ['allergyDetails', EXAMPLE.allergyDetails[locale]],
        ['medication', 'no'],
      ]),
    );
  const kk = inLocale('kk');
  const ru = inLocale('ru');
  // Свободный текст пациент пишет на одном языке, а пример должен читаться на обоих
  return {
    ...ru,
    items: ru.items.map((item, index) => ({
      ...item,
      valueKk: kk.items[index]?.valueKk ?? null,
    })),
  };
}

const memoryStore: DraftStore = {
  load: () => Promise.resolve(undefined),
  save: () => Promise.resolve(),
  remove: () => Promise.resolve(),
  purge: () => Promise.resolve(),
};

export function createDemoSession(onSubmit: (summary: IntakeSummary) => void): IntakeSession {
  const form: IntakeForm = {
    id: 'demo',
    titleRu: 'Демо',
    titleKk: 'Демо',
    doctorName: 'Тестова Айгуль',
    startsAt: demoVisit(),
    locale: currentLocale(),
    consentAt: null,
    questions: DEMO_QUESTIONS,
    answers: [],
  };
  const done = () => Promise.resolve({ status: 204 });
  const api: IntakeApi = {
    requestCode: done,
    verifyCode: () => Promise.resolve({ status: 200, data: { intakeId: form.id } }),
    getForm: () => Promise.resolve({ status: 200, data: form }),
    giveConsent: done,
    saveAnswers: done,
    submit: (_id, _key, _locale, answers) => {
      const given = answers.flatMap(({ questionId, value }): [string, AnswerValue][] =>
        value === null ? [] : [[questionId, value]],
      );
      onSubmit(buildSummary(DEMO_QUESTIONS, new Map(given)));
      return Promise.resolve({ status: 200 });
    },
  };
  return new IntakeSession('demo', api, memoryStore, currentLocale);
}
