import { type AnswerValue, missingRequired, visibleQuestions } from '@anamio/shared';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';
import type { Draft, IntakeForm } from './draft-store';
import { type IntakeSession, type IntakeState, validAnswers } from './intake-session';
import { QuestionField } from './QuestionField';

const REVIEW = 'review';

interface Props {
  session: IntakeSession;
  state: IntakeState;
  draft: Draft;
}

/** Один вопрос на экран, в конце — проверка и отправка. */
export function FormScreen({ session, state, draft }: Props) {
  const { t } = useTranslation();
  const { pick } = useLocale();
  const [showError, setShowError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const answers = validAnswers(draft);
  const questions = visibleQuestions(draft.form.questions, answers);
  // Без сохранённого места (например, на другом устройстве) — к первому вопросу без ответа
  const position =
    draft.position ?? questions.find((question) => !answers.has(question.id))?.id ?? REVIEW;
  const index = questions.findIndex((question) => question.id === position);
  const question = questions[index];

  // Запоминаем место сразу, иначе первая же буква ответа перебросит на следующий вопрос
  useEffect(() => {
    if (draft.position === null) void session.setPosition(position);
  }, [draft.position, position, session]);

  // Новый вопрос начинаем с заголовка: его прочитает и программа чтения с экрана
  useEffect(() => {
    heading.current?.focus();
  }, [position]);

  const go = (target: string | undefined) => {
    setShowError(false);
    void session.setPosition(target ?? REVIEW);
  };

  if (!question) {
    return (
      <ReviewScreen session={session} state={state} draft={draft} heading={heading} onEdit={go} />
    );
  }

  const unanswered = question.required && !answers.has(question.id);

  function next(event: FormEvent) {
    event.preventDefault();
    if (unanswered) setShowError(true);
    else go(questions[index + 1]?.id);
  }

  return (
    <form className="card" noValidate onSubmit={next}>
      <div>
        <p className="hint">
          {t('form.progress', { current: index + 1, total: questions.length })}
          {question.required && ` · ${t('form.required')}`}
        </p>
        <progress value={index + 1} max={questions.length} aria-hidden="true" />
      </div>
      <h1 id="question" ref={heading} tabIndex={-1}>
        {pick(question)}
      </h1>
      <QuestionField
        key={question.id}
        question={question}
        value={draft.answers[question.id]}
        labelledBy="question"
        describedBy={showError && unanswered ? 'question-error' : undefined}
        onChange={(value) => void session.setAnswer(question.id, value)}
      />
      {showError && unanswered && (
        <p id="question-error" role="alert" className="field-error">
          ✕ {t('form.requiredError')}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button primary">
          {t('form.next')}
        </button>
        {index > 0 && (
          <button
            type="button"
            className="button secondary"
            onClick={() => go(questions[index - 1]?.id)}
          >
            {t('form.back')}
          </button>
        )}
        {!question.required && answers.has(question.id) && (
          <button
            type="button"
            className="button ghost"
            onClick={() => void session.setAnswer(question.id, null)}
          >
            {t('form.clear')}
          </button>
        )}
      </div>
    </form>
  );
}

function ReviewScreen({
  session,
  state,
  draft,
  heading,
  onEdit,
}: Props & { heading: React.RefObject<HTMLHeadingElement | null>; onEdit: (id: string) => void }) {
  const { t } = useTranslation();
  const { pick, locale, formatDate } = useLocale();
  const answers = validAnswers(draft);
  const missing = new Set(missingRequired(draft.form.questions, answers).map(({ id }) => id));
  const pending = draft.submissionKey !== null;

  const display = (question: IntakeForm['questions'][number], value: AnswerValue | undefined) => {
    if (value === undefined) return t('form.notStated');
    if (question.type === 'DATE') return formatDate(String(value));
    const label = (item: string) =>
      question.options.find((option) => option.value === item)?.[locale] ?? item;
    return Array.isArray(value) ? value.map(label).join(', ') : label(String(value));
  };

  return (
    <section className="card">
      <h1 ref={heading} tabIndex={-1}>
        {t('form.review')}
      </h1>
      <p>{t('form.reviewDescription')}</p>
      <dl className="answers">
        {visibleQuestions(draft.form.questions, answers).map((question) => (
          <div key={question.id}>
            <dt>{pick(question)}</dt>
            <dd>
              <span className={missing.has(question.id) ? 'field-error' : undefined}>
                {display(question, answers.get(question.id))}
              </span>
              {!pending && (
                <button
                  type="button"
                  className="button ghost"
                  aria-label={`${t('form.edit')}: ${pick(question)}`}
                  onClick={() => onEdit(question.id)}
                >
                  {t('form.edit')}
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {state.rejected && <Notice tone="error" title={t('form.rejected')} />}
      {missing.size > 0 && <Notice tone="error" title={t('form.missing')} />}
      {pending && state.sync === 'offline' && <Notice tone="warning" title={t('form.queued')} />}
      <button
        type="button"
        className="button primary"
        disabled={missing.size > 0 || (pending && state.sync === 'saving')}
        onClick={() => void session.submit()}
      >
        {t(
          pending
            ? state.sync === 'saving'
              ? 'form.submitting'
              : 'retry'
            : 'form.submit',
        )}
      </button>
    </section>
  );
}
