import type { AnswerValue } from '@anamio/shared';
import { describe, expect, it } from 'vitest';
import type { TemplateQuestion } from '../intake/form';
import { buildSummary } from './summary';

const base = { required: false, scaleMin: null, scaleMax: null, conditions: [], options: [] };

const questions: TemplateQuestion[] = [
  {
    ...base,
    id: 'has',
    type: 'SINGLE_CHOICE',
    tag: 'ALLERGY',
    textRu: 'Есть аллергия?',
    textKk: 'Аллергия бар ма?',
    options: [
      { value: 'yes', ru: 'Да', kk: 'Иә' },
      { value: 'no', ru: 'Нет', kk: 'Жоқ', negative: true },
      { value: 'unknown', ru: 'Не знаю', kk: 'Білмеймін' },
    ],
  },
  {
    ...base,
    id: 'which',
    type: 'TEXT',
    tag: 'ALLERGY',
    textRu: 'На что?',
    textKk: 'Неге?',
    conditions: [{ sourceQuestionId: 'has', operator: 'EQUALS', value: 'yes' }],
  },
  {
    ...base,
    id: 'pain',
    type: 'SCALE',
    tag: 'COMPLAINT',
    textRu: 'Боль',
    textKk: 'Ауырсыну',
    scaleMin: 0,
    scaleMax: 10,
  },
];

const summary = (answers: Record<string, AnswerValue>) =>
  buildSummary(questions, new Map(Object.entries(answers)));

describe('buildSummary', () => {
  it('без ответа — «не указано», а не «нет»', () => {
    const result = summary({});
    expect(result.allergy).toBe('NOT_STATED');
    expect(result.items[0]?.valueRu).toBeNull();
  });

  it('предупреждает об указанной аллергии и показывает её', () => {
    const result = summary({ has: 'yes', which: 'Пенициллин' });
    expect(result.allergy).toBe('REPORTED');
    expect(result.items.map((item) => item.valueKk)).toEqual(['Иә', 'Пенициллин', null]);
  });

  it('предупреждает и при «не знаю»', () => {
    expect(summary({ has: 'unknown' }).allergy).toBe('REPORTED');
  });

  it('явное «нет» не считает предупреждением', () => {
    expect(summary({ has: 'no' }).allergy).toBe('DENIED');
  });

  it('не показывает ответ на скрытый вопрос', () => {
    const result = summary({ has: 'no', which: 'Пенициллин' });
    expect(result.allergy).toBe('DENIED');
    expect(JSON.stringify(result)).not.toContain('Пенициллин');
  });

  it('показывает шкалу вместе с максимумом, включая ноль', () => {
    expect(summary({ pain: 0 }).items[1]?.valueRu).toBe('0 / 10');
  });
});
