import { describe, expect, it } from 'vitest';
import { type TemplateQuestion, templateProblems } from './template.js';

const YES_NO = [
  { value: 'yes', ru: 'Да', kk: 'Иә' },
  { value: 'no', ru: 'Нет', kk: 'Жоқ', negative: true },
];

const question = (id: string, extra: Partial<TemplateQuestion> = {}): TemplateQuestion => ({
  id,
  type: 'SINGLE_CHOICE',
  tag: 'OTHER',
  required: false,
  textRu: id,
  textKk: id,
  options: YES_NO,
  scaleMin: null,
  scaleMax: null,
  conditions: [],
  ...extra,
});

const allergy = question('allergy', { tag: 'ALLERGY' });
const medication = question('medication', { tag: 'MEDICATION' });
const whenYes = [
  { sourceQuestionId: 'allergy', operator: 'EQUALS' as const, value: 'yes' },
];

const problems = (questions: TemplateQuestion[], titleKk = 'Сауалнама') =>
  templateProblems({ titleRu: 'Анкета', titleKk, questions }).map(({ code }) => code);

describe('templateProblems', () => {
  it('пропускает готовый шаблон', () => {
    expect(problems([allergy, question('details', { conditions: whenYes }), medication])).toEqual(
      [],
    );
  });

  it('требует вопросы об аллергии и препаратах', () => {
    expect(problems([])).toEqual(['NO_ALLERGY', 'NO_MEDICATION']);
  });

  it('не считает вопрос о препаратах, который видят не все', () => {
    expect(problems([allergy, { ...medication, conditions: whenYes }])).toEqual(['NO_MEDICATION']);
  });

  it('требует перевод названия, вопроса и вариантов', () => {
    const untranslated = question('q', {
      textKk: ' ',
      options: [YES_NO[0]!, { value: 'no', ru: 'Нет', kk: '' }],
    });
    expect(problems([allergy, medication, untranslated], '')).toEqual([
      'TITLE_MISSING',
      'TEXT_MISSING',
      'OPTION_TEXT_MISSING',
    ]);
  });

  it('проверяет варианты и шкалу', () => {
    const scale = (scaleMin: number | null, scaleMax: number | null) =>
      problems([allergy, medication, question('s', { type: 'SCALE', scaleMin, scaleMax })]);
    expect(scale(0, 10)).toEqual([]);
    for (const [min, max] of [[null, 10], [5, 5], [0, 11], [-1, 5]] as const) {
      expect(scale(min, max)).toEqual(['SCALE_INVALID']);
    }
    const options = (list: TemplateQuestion['options']) =>
      problems([allergy, medication, question('o', { options: list })]);
    expect(options([YES_NO[0]!])).toEqual(['TOO_FEW_OPTIONS']);
    expect(options([YES_NO[0]!, YES_NO[0]!])).toEqual(['OPTION_DUPLICATE']);
  });

  it('условие — только на вопрос выше, с подходящим оператором и значением', () => {
    const dependent = (condition: Partial<TemplateQuestion['conditions'][number]>) =>
      question('d', { conditions: [{ ...whenYes[0]!, ...condition }] });
    expect(problems([dependent({}), allergy, medication])).toEqual(['CONDITION_INVALID']);
    expect(problems([allergy, medication, dependent({ sourceQuestionId: 'd' })])).toEqual([
      'CONDITION_INVALID',
    ]);
    expect(problems([allergy, medication, dependent({ value: 'удалённый' })])).toEqual([
      'CONDITION_INVALID',
    ]);
    expect(problems([allergy, medication, dependent({ operator: 'INCLUDES' })])).toEqual([
      'CONDITION_INVALID',
    ]);
  });
});
