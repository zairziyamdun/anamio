import { describe, expect, it } from 'vitest';
import {
  type AnswerValue,
  type FormQuestion,
  isValidAnswer,
  missingRequired,
  type QuestionCondition,
  visibleQuestions,
} from './form.js';

function question(id: string, extra: Partial<FormQuestion> = {}): FormQuestion {
  return {
    id,
    type: 'TEXT',
    required: false,
    options: [],
    scaleMin: null,
    scaleMax: null,
    conditions: [],
    ...extra,
  };
}

const when = (
  sourceQuestionId: string,
  operator: QuestionCondition['operator'],
  value: string | number,
): QuestionCondition => ({ sourceQuestionId, operator, value });

const ids = (questions: FormQuestion[]) => questions.map(({ id }) => id);
const answers = (values: Record<string, AnswerValue>) => new Map(Object.entries(values));

describe('visibleQuestions', () => {
  it.each<[QuestionCondition['operator'], string | number, AnswerValue, AnswerValue]>([
    ['EQUALS', 'yes', 'yes', 'no'],
    ['NOT_EQUALS', 'no', 'yes', 'no'],
    ['INCLUDES', 'b', ['a', 'b'], ['a']],
    ['GREATER_THAN', 5, 6, 5],
    ['LESS_THAN', 5, 4, 5],
  ])('%s %s: показывает при %j, скрывает при %j', (operator, value, shown, hidden) => {
    const form = [question('a'), question('b', { conditions: [when('a', operator, value)] })];
    expect(ids(visibleQuestions(form, answers({ a: shown })))).toEqual(['a', 'b']);
    expect(ids(visibleQuestions(form, answers({ a: hidden })))).toEqual(['a']);
  });

  it('скрывает зависимый вопрос, пока нет ответа, даже при NOT_EQUALS', () => {
    const form = [question('a'), question('b', { conditions: [when('a', 'NOT_EQUALS', 'x')] })];
    expect(ids(visibleQuestions(form, answers({})))).toEqual(['a']);
  });

  it('требует выполнения всех условий', () => {
    const form = [
      question('a'),
      question('b'),
      question('c', { conditions: [when('a', 'EQUALS', '1'), when('b', 'EQUALS', '1')] }),
    ];
    expect(ids(visibleQuestions(form, answers({ a: '1', b: '2' })))).toEqual(['a', 'b']);
    expect(ids(visibleQuestions(form, answers({ a: '1', b: '1' })))).toEqual(['a', 'b', 'c']);
  });

  it('скрывает всю цепочку, хотя старый ответ в середине остался', () => {
    const form = [
      question('a'),
      question('b', { conditions: [when('a', 'EQUALS', 'yes')] }),
      question('c', { conditions: [when('b', 'EQUALS', 'yes')] }),
    ];
    expect(ids(visibleQuestions(form, answers({ a: 'no', b: 'yes' })))).toEqual(['a']);
  });
});

describe('missingRequired', () => {
  it('требует только видимые вопросы', () => {
    const form = [
      question('a', { required: true }),
      question('b', { required: true, conditions: [when('a', 'EQUALS', 'yes')] }),
    ];
    expect(ids(missingRequired(form, answers({})))).toEqual(['a']);
    expect(ids(missingRequired(form, answers({ a: 'no' })))).toEqual([]);
    expect(ids(missingRequired(form, answers({ a: 'yes' })))).toEqual(['b']);
  });
});

describe('isValidAnswer', () => {
  const options = [
    { value: 'a', ru: 'А', kk: 'А' },
    { value: 'b', ru: 'Б', kk: 'Б' },
    { value: 'none', ru: 'Нет', kk: 'Жоқ', negative: true },
  ];
  const single = question('q', { type: 'SINGLE_CHOICE', options });
  const multiple = question('q', { type: 'MULTIPLE_CHOICE', options });
  const scale = question('q', { type: 'SCALE', scaleMin: 0, scaleMax: 10 });
  const date = question('q', { type: 'DATE' });

  it.each<[string, FormQuestion, unknown, boolean]>([
    ['вариант из списка', single, 'a', true],
    ['чужой вариант', single, 'x', false],
    ['несколько вариантов', multiple, ['a', 'b'], true],
    ['пустой выбор', multiple, [], false],
    ['повтор варианта', multiple, ['a', 'a'], false],
    ['«нет» вместе с другим', multiple, ['a', 'none'], false],
    ['только «нет»', multiple, ['none'], true],
    ['граница шкалы', scale, 10, true],
    ['вне шкалы', scale, 11, false],
    ['дробь на шкале', scale, 1.5, false],
    ['текст', question('q'), 'Кашель', true],
    ['пробелы вместо текста', question('q'), '  ', false],
    ['слишком длинный текст', question('q'), 'x'.repeat(2001), false],
    ['дата', date, '2026-02-28', true],
    ['несуществующая дата', date, '2026-02-30', false],
  ])('%s', (_, target, value, expected) => {
    expect(isValidAnswer(target, value)).toBe(expected);
  });
});
