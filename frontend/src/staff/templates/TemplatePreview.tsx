import {
  type AnswerValue,
  isValidAnswer,
  type TemplateQuestion,
  visibleQuestions,
} from '@anamio/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n/use-locale';
import { QuestionField } from '../../patient/QuestionField';

/** Анкета глазами пациента, все вопросы сразу. */
export function TemplatePreview({ questions }: { questions: TemplateQuestion[] }) {
  const { t } = useTranslation();
  const { pick } = useLocale();
  const [values, setValues] = useState<Record<string, AnswerValue | null>>({});

  const answers = new Map(
    questions.flatMap((question) => {
      const value = values[question.id];
      return isValidAnswer(question, value) ? [[question.id, value] as const] : [];
    }),
  );
  const visible = visibleQuestions(questions, answers);

  return (
    <>
      <p className="hint">{t('builder.previewHint')}</p>
      {visible.map((question, index) => (
        <section key={question.id} className="card">
          <p className="hint">
            {t('form.progress', { current: index + 1, total: visible.length })}
            {question.required && ` · ${t('form.required')}`}
          </p>
          <h2 id={`preview-${question.id}`}>{pick(question) || t('builder.untitled')}</h2>
          <QuestionField
            question={question}
            value={values[question.id] ?? undefined}
            labelledBy={`preview-${question.id}`}
            onChange={(value) => setValues((current) => ({ ...current, [question.id]: value }))}
          />
        </section>
      ))}
    </>
  );
}
