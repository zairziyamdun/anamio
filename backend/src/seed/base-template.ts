import type { QuestionCondition, QuestionOption } from '@anamio/shared';
import { randomUUID } from 'node:crypto';
import type { PrismaClient, QuestionTag, QuestionType, Specialty } from '../generated/prisma/client';

interface SeedQuestion {
  key: string;
  type: QuestionType;
  tag: QuestionTag;
  required?: boolean;
  ru: string;
  kk: string;
  options?: QuestionOption[];
  scale?: [min: number, max: number];
  when?: { key: string; operator: QuestionCondition['operator']; value: string | number };
}

const YES_NO: QuestionOption[] = [
  { value: 'yes', ru: 'Да', kk: 'Иә' },
  { value: 'no', ru: 'Нет', kk: 'Жоқ', negative: true },
  { value: 'unknown', ru: 'Не знаю', kk: 'Білмеймін' },
];

/** Общая анкета для всех специальностей. Отдельные шаблоны — раздел 4 плана. */
const QUESTIONS: SeedQuestion[] = [
  {
    key: 'complaint',
    type: 'TEXT',
    tag: 'COMPLAINT',
    required: true,
    ru: 'Что вас беспокоит?',
    kk: 'Сізді не мазалайды?',
  },
  {
    key: 'since',
    type: 'SINGLE_CHOICE',
    tag: 'COMPLAINT',
    ru: 'Как давно это началось?',
    kk: 'Бұл қашан басталды?',
    options: [
      { value: 'days', ru: 'Несколько дней назад', kk: 'Бірнеше күн бұрын' },
      { value: 'weeks', ru: 'Несколько недель назад', kk: 'Бірнеше апта бұрын' },
      { value: 'months', ru: 'Больше месяца назад', kk: 'Бір айдан астам уақыт бұрын' },
    ],
  },
  {
    key: 'severity',
    type: 'SCALE',
    tag: 'COMPLAINT',
    required: true,
    ru: 'Насколько сильно это беспокоит? 0 — не беспокоит, 10 — невыносимо',
    kk: 'Бұл қаншалықты қатты мазалайды? 0 — мазаламайды, 10 — төзгісіз',
    scale: [0, 10],
  },
  {
    key: 'chronic',
    type: 'MULTIPLE_CHOICE',
    tag: 'HISTORY',
    ru: 'Есть ли хронические заболевания?',
    kk: 'Созылмалы ауруларыңыз бар ма?',
    options: [
      { value: 'hypertension', ru: 'Повышенное давление', kk: 'Жоғары қан қысымы' },
      { value: 'diabetes', ru: 'Сахарный диабет', kk: 'Қант диабеті' },
      { value: 'asthma', ru: 'Астма', kk: 'Демікпе' },
      { value: 'other', ru: 'Другое', kk: 'Басқа' },
      { value: 'none', ru: 'Нет', kk: 'Жоқ', negative: true },
    ],
  },
  {
    key: 'chronicOther',
    type: 'TEXT',
    tag: 'HISTORY',
    required: true,
    ru: 'Какие ещё заболевания?',
    kk: 'Тағы қандай аурулар?',
    when: { key: 'chronic', operator: 'INCLUDES', value: 'other' },
  },
  {
    key: 'allergy',
    type: 'SINGLE_CHOICE',
    tag: 'ALLERGY',
    required: true,
    ru: 'Есть ли у вас аллергия?',
    kk: 'Аллергияңыз бар ма?',
    options: YES_NO,
  },
  {
    key: 'allergyDetails',
    type: 'TEXT',
    tag: 'ALLERGY',
    required: true,
    ru: 'На что аллергия и как она проявляется?',
    kk: 'Неге аллергияңыз бар және ол қалай білінеді?',
    when: { key: 'allergy', operator: 'EQUALS', value: 'yes' },
  },
  {
    key: 'medication',
    type: 'SINGLE_CHOICE',
    tag: 'MEDICATION',
    required: true,
    ru: 'Принимаете ли вы сейчас лекарства?',
    kk: 'Қазір дәрі қабылдап жүрсіз бе?',
    options: YES_NO,
  },
  {
    key: 'medicationDetails',
    type: 'TEXT',
    tag: 'MEDICATION',
    required: true,
    ru: 'Какие лекарства и в какой дозе?',
    kk: 'Қандай дәрілер және қандай мөлшерде?',
    when: { key: 'medication', operator: 'EQUALS', value: 'yes' },
  },
  {
    key: 'lastVisit',
    type: 'DATE',
    tag: 'HISTORY',
    ru: 'Когда вы в последний раз были у врача?',
    kk: 'Дәрігерге соңғы рет қашан қаралдыңыз?',
  },
];

/** Публикует анкету один раз: опубликованная версия неизменяема. */
export async function publishBaseTemplate(
  prisma: PrismaClient,
  specialty: Specialty,
  versionId: string,
): Promise<string> {
  if (await prisma.templateVersion.count({ where: { id: versionId } })) return versionId;

  const ids = new Map(QUESTIONS.map(({ key }) => [key, randomUUID()]));
  const idOf = (key: string) => {
    const id = ids.get(key);
    if (!id) throw new Error(`Нет вопроса ${key}`);
    return id;
  };
  await prisma.$transaction(async (tx) => {
    await tx.template.create({
      data: {
        specialty,
        versions: {
          create: {
            id: versionId,
            number: 1,
            status: 'PUBLISHED',
            publishedAt: new Date(),
            titleRu: 'Анкета перед приёмом',
            titleKk: 'Қабылдау алдындағы сауалнама',
          },
        },
      },
    });
    await tx.question.createMany({
      data: QUESTIONS.map((question, index) => ({
        id: idOf(question.key),
        versionId,
        position: index + 1,
        type: question.type,
        tag: question.tag,
        required: question.required ?? false,
        textRu: question.ru,
        textKk: question.kk,
        options: question.options?.map((option) => ({ ...option })),
        scaleMin: question.scale?.[0],
        scaleMax: question.scale?.[1],
      })),
    });
    await tx.condition.createMany({
      data: QUESTIONS.flatMap(({ key, when }) =>
        when
          ? [
              {
                questionId: idOf(key),
                sourceQuestionId: idOf(when.key),
                operator: when.operator,
                value: when.value,
              },
            ]
          : [],
      ),
    });
  });
  return versionId;
}
