import { type Answers, type AnswerValue, templateProblems, visibleQuestions } from '@anamio/shared';
import { describe, expect, it } from 'vitest';
import { buildSummary } from '../doctor/summary';
import { SEED_TEMPLATES } from './templates';

const answers = (values: Record<string, AnswerValue>): Answers => new Map(Object.entries(values));

describe.each(Object.entries(SEED_TEMPLATES))('шаблон %s', (_, template) => {
  const summary = (values: Record<string, AnswerValue>) =>
    buildSummary(template.questions, answers(values));

  it('готов к публикации на обоих языках', () => {
    expect(templateProblems(template)).toEqual([]);
  });

  it('предупреждает об аллергии и препаратах', () => {
    const result = summary({
      allergy: 'yes',
      allergyDetails: 'Пенициллин',
      medication: 'yes',
      medicationDetails: 'Аспирин',
    });
    expect(result).toMatchObject({ allergy: 'REPORTED', medication: 'REPORTED' });
    const shown = result.items.map((item) => item.valueRu);
    expect(shown).toEqual(expect.arrayContaining(['Пенициллин', 'Аспирин']));
  });

  it('без ответа показывает «не указано»', () => {
    expect(summary({})).toMatchObject({ allergy: 'NOT_STATED', medication: 'NOT_STATED' });
  });
});

describe('шаблон терапевта', () => {
  const { questions } = SEED_TEMPLATES.THERAPIST;
  const visible = (values: Record<string, AnswerValue>) =>
    visibleQuestions(questions, answers(values)).map(({ id }) => id);

  it('состоит из 30 вопросов', () => {
    expect(questions).toHaveLength(30);
  });

  it('раскрывает условный блок и прячет его целиком', () => {
    expect(visible({ symptoms: ['cough'], cough: 'wet' })).toEqual(
      expect.arrayContaining(['cough', 'sputum']),
    );
    const hidden = visible({ symptoms: ['none'], cough: 'wet' });
    expect(hidden).not.toContain('cough');
    expect(hidden).not.toContain('sputum');
  });
});
