import {
  MAX_QUESTIONS,
  type TemplateContent,
  type TemplateProblem,
  templateProblems,
  type TemplateQuestion,
} from '@anamio/shared';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { api } from '../../api/client';
import type { components } from '../../api/schema';
import { useLocale } from '../../i18n/use-locale';
import { ConfirmButton } from '../../ui/ConfirmButton';
import { Icon } from '../../ui/icons';
import { Notice } from '../../ui/Notice';
import { DraftSaver, type SaveDraft } from './draft-saver';
import { moveQuestion, newQuestion, removeQuestion } from './edit';
import { QuestionEditor } from './QuestionEditor';
import { TemplatePreview } from './TemplatePreview';

type Version = components['schemas']['TemplateVersionDto'];

const saveTo =
  (id: string): SaveDraft =>
  async (content, updatedAt) => {
    try {
      const { data, response } = await api.PUT('/api/templates/versions/{id}', {
        params: { path: { id } },
        body: { ...content, updatedAt },
      });
      return { status: response.status, updatedAt: data?.updatedAt };
    } catch {
      return { status: 0 };
    }
  };

export function TemplateEditor({ version, reload }: { version: Version; reload: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [saver] = useState(() => {
    const { titleRu, titleKk, questions, updatedAt, id } = version;
    return new DraftSaver({ titleRu, titleKk, questions }, updatedAt, saveTo(id));
  });
  const { content, sync } = useSyncExternalStore(saver.subscribe, saver.getState);
  const [openId, setOpenId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saver.hasUnsaved) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      void saver.flush();
    };
  }, [saver]);

  const { questions } = content;
  const problems = templateProblems(content);
  const params = { path: { id: version.id } };

  const setQuestions = (update: (questions: TemplateQuestion[]) => TemplateQuestion[]) =>
    saver.change((current) => ({ ...current, questions: update(current.questions) }));

  /** Общая часть публикации и удаления: после успеха — к списку. */
  async function finish(request: () => Promise<{ response: Response }>) {
    setBusy(true);
    setError(null);
    try {
      const { response } = await request();
      if (response.ok) await navigate('/staff/templates');
      else setError(t(response.status === 409 ? 'builder.conflict' : 'error.unknown'));
    } catch {
      setError(t('error.network'));
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!(await saver.flush())) return;
    await finish(() =>
      api.POST('/api/templates/versions/{id}/publish', {
        params,
        body: { updatedAt: saver.revision },
      }),
    );
  }

  const titleField = (key: 'titleRu' | 'titleKk') => (
    <label className="field">
      {t(`builder.${key}`)}
      <input
        maxLength={200}
        lang={key === 'titleKk' ? 'kk' : 'ru'}
        value={content[key]}
        onChange={({ target }) => saver.change((current) => ({ ...current, [key]: target.value }))}
      />
    </label>
  );

  return (
    <>
      <div className="builder-header">
        <h1>
          {t(`specialty.${version.specialty}`)}. {t('builder.draft', { number: version.number })}
        </h1>
        <p role="status" className={`sync ${sync === 'failed' ? 'sync-offline' : ''}`}>
          {sync !== 'conflict' && t(`builder.${sync}`)}
        </p>
        <button
          type="button"
          className="button secondary"
          onClick={() => setPreview((current) => !current)}
        >
          {t(preview ? 'builder.toEditor' : 'builder.preview')}
        </button>
      </div>
      {sync === 'failed' && (
        <button type="button" className="button secondary" onClick={() => void saver.flush()}>
          {t('retry')}
        </button>
      )}
      {sync === 'conflict' && (
        <Notice tone="error" title={t('builder.conflict')}>
          <button type="button" className="button secondary" onClick={reload}>
            {t('builder.reload')}
          </button>
        </Notice>
      )}

      <div className="split">
        <div className="stack">
          {preview ? (
            <TemplatePreview questions={questions} />
          ) : (
            <>
              <section className="card grid">
                {titleField('titleRu')}
                {titleField('titleKk')}
              </section>
              <h2>{t('builder.questions', { count: questions.length })}</h2>
              <ol className="list">
                {questions.map((question, index) => (
                  <li key={question.id} id={`question-${question.id}`} className="card">
                    <QuestionRow
                      question={question}
                      number={index + 1}
                      questions={questions}
                      problems={problems}
                      open={openId === question.id}
                      onToggle={() =>
                        setOpenId((current) => (current === question.id ? null : question.id))
                      }
                    />
                    {openId === question.id && (
                      <>
                        <QuestionEditor
                          question={question}
                          above={questions.slice(0, index)}
                          onChange={(update) =>
                            setQuestions((all) =>
                              all.map((item) => (item.id === question.id ? update(item) : item)),
                            )
                          }
                        />
                        <div className="actions">
                          <button
                            type="button"
                            className="button secondary"
                            disabled={index === 0}
                            onClick={() => setQuestions((all) => moveQuestion(all, index, -1))}
                          >
                            ↑ {t('builder.up')}
                          </button>
                          <button
                            type="button"
                            className="button secondary"
                            disabled={index === questions.length - 1}
                            onClick={() => setQuestions((all) => moveQuestion(all, index, 1))}
                          >
                            ↓ {t('builder.down')}
                          </button>
                          <ConfirmButton
                            label={t('builder.deleteQuestion')}
                            question={t('builder.deleteQuestionConfirm')}
                            onConfirm={() => setQuestions((all) => removeQuestion(all, question.id))}
                          />
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className="button secondary"
                disabled={questions.length >= MAX_QUESTIONS}
                onClick={() => {
                  const question = newQuestion();
                  setQuestions((all) => [...all, question]);
                  setOpenId(question.id);
                }}
              >
                <Icon name="plus" />
                {t('builder.addQuestion')}
              </button>
            </>
          )}
        </div>
        <section className="card split-aside">
          <Problems content={content} problems={problems} onOpen={(id) => {
            setPreview(false);
            setOpenId(id);
            requestAnimationFrame(() =>
              document.getElementById(`question-${id}`)?.scrollIntoView({ block: 'start' }),
            );
          }} />
          {error && <Notice tone="error" title={error} />}
          <div className="actions">
            <ConfirmButton
              tone="primary"
              label={t('builder.publish')}
              question={t('builder.publishConfirm')}
              disabled={busy || problems.length > 0 || sync === 'conflict'}
              onConfirm={() => void publish()}
            />
            <ConfirmButton
              label={t('builder.deleteDraft')}
              question={t('builder.deleteDraftConfirm')}
              disabled={busy}
              onConfirm={() =>
                void finish(() => api.DELETE('/api/templates/versions/{id}', { params }))
              }
            />
          </div>
        </section>
      </div>
    </>
  );
}

interface RowProps {
  question: TemplateQuestion;
  number: number;
  questions: TemplateQuestion[];
  problems: TemplateProblem[];
  open: boolean;
  onToggle: () => void;
}

function QuestionRow({ question, number, questions, problems, open, onToggle }: RowProps) {
  const { t } = useTranslation();
  const { pick, locale } = useLocale();
  const own = problems.filter((problem) => problem.questionId === question.id);
  const conditions = question.conditions.map(({ sourceQuestionId, operator, value }) => {
    const source = questions.find((item) => item.id === sourceQuestionId);
    const answer = source?.options.find((option) => option.value === value)?.[locale] ?? value;
    const text = (source && pick(source)) || t('builder.untitled');
    return `«${text}» ${t(`operator.${operator}`)} «${answer}»`;
  });

  return (
    <div>
      <button type="button" className="question-row" aria-expanded={open} onClick={onToggle}>
        <span>
          {number}. {pick(question) || t('builder.untitled')}
        </span>
        <Icon name="chevron" />
      </button>
      <p className="hint">
        {t(`questionTag.${question.tag}`)} · {t(`questionType.${question.type}`)}
        {question.required && ` · ${t('form.required')}`}
      </p>
      {conditions.length > 0 && (
        <p className="hint">{t('builder.when', { conditions: conditions.join('; ') })}</p>
      )}
      {own.map(({ code }) => (
        <p key={code} className="field-error">
          ✕ {t(`problem.${code}`)}
        </p>
      ))}
    </div>
  );
}

function Problems({ content, problems, onOpen }: {
  content: TemplateContent;
  problems: TemplateProblem[];
  onOpen: (questionId: string) => void;
}) {
  const { t } = useTranslation();
  if (problems.length === 0) return <Notice tone="success" title={t('builder.ready')} />;
  return (
    <Notice tone="warning" title={t('builder.notReady')}>
      <ul className="problems">
        {problems.map(({ code, questionId }) => (
          <li key={`${code}${questionId ?? ''}`}>
            {questionId ? (
              <button type="button" className="link" onClick={() => onOpen(questionId)}>
                {t('builder.source')}{' '}
                {content.questions.findIndex((question) => question.id === questionId) + 1}:{' '}
                {t(`problem.${code}`)}
              </button>
            ) : (
              t(`problem.${code}`)
            )}
          </li>
        ))}
      </ul>
    </Notice>
  );
}
