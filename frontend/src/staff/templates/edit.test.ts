import { visibleQuestions } from '@anamio/shared';
import { describe, expect, it } from 'vitest';
import { changeType, conditionOn, moveQuestion, newQuestion, removeQuestion } from './edit';

describe('правка черновика', () => {
  it('удаляет вопрос вместе с условиями на него', () => {
    const source = newQuestion();
    const dependent = { ...newQuestion(), conditions: [conditionOn(source)] };
    expect(removeQuestion([source, dependent], source.id)).toEqual([
      { ...dependent, conditions: [] },
    ]);
  });

  it('новое условие сразу работает', () => {
    const source = newQuestion();
    const dependent = { ...newQuestion(), conditions: [conditionOn(source)] };
    const answers = new Map([[source.id, source.options[0]!.value]]);
    expect(visibleQuestions([source, dependent], answers)).toHaveLength(2);
    expect(visibleQuestions([source, dependent], new Map())).toHaveLength(1);
  });

  it('меняет порядок', () => {
    const [a, b, c] = [newQuestion(), newQuestion(), newQuestion()];
    expect(moveQuestion([a, b, c], 2, -1)).toEqual([a, c, b]);
    expect(moveQuestion([a, b, c], 0, 1)).toEqual([b, a, c]);
  });

  it('при смене типа убирает лишнее', () => {
    const question = newQuestion();
    expect(changeType(question, 'MULTIPLE_CHOICE').options).toEqual(question.options);
    expect(changeType(question, 'SCALE')).toMatchObject({ options: [], scaleMin: 0, scaleMax: 10 });
    expect(changeType(changeType(question, 'SCALE'), 'TEXT')).toMatchObject({ scaleMax: null });
  });
});
