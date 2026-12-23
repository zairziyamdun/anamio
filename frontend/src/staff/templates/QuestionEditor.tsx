import {
  conditionOperators,
  isChoice,
  MAX_OPTIONS,
  type QuestionCondition,
  type QuestionOption,
  type QuestionTag,
  type QuestionType,
  type TemplateQuestion,
} from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../i18n/use-locale';
import { changeType, conditionOn, newOption } from './edit';

const TYPES: QuestionType[] = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'SCALE', 'TEXT', 'DATE'];
const TAGS: QuestionTag[] = ['COMPLAINT', 'HISTORY', 'ALLERGY', 'MEDICATION', 'OTHER'];

interface Props {
  question: TemplateQuestion;
  /** Вопросы выше: условие может ссылаться только на них */
  above: TemplateQuestion[];
  onChange: (update: (question: TemplateQuestion) => TemplateQuestion) => void;
}

export function QuestionEditor({ question, above, onChange }: Props) {
  const { t } = useTranslation();
  const set = (change: Partial<TemplateQuestion>) =>
    onChange((current) => ({ ...current, ...change }));

  return (
    <>
      <div className="grid">
        <label className="field">
          {t('builder.textRu')}
          <textarea
            rows={2}
            maxLength={500}
            lang="ru"
            value={question.textRu}
            onChange={(event) => set({ textRu: event.target.value })}
          />
        </label>
        <label className="field">
          {t('builder.textKk')}
          <textarea
            rows={2}
            maxLength={500}
            lang="kk"
            value={question.textKk}
            onChange={(event) => set({ textKk: event.target.value })}
          />
        </label>
        <label className="field">
          {t('builder.type')}
          <select
            value={question.type}
            onChange={(event) => {
              const type = event.target.value as QuestionType;
              onChange((current) => changeType(current, type));
            }}
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`questionType.${type}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t('builder.tag')}
          <select
            value={question.tag}
            onChange={(event) => set({ tag: event.target.value as QuestionTag })}
          >
            {TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {t(`questionTag.${tag}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="choice">
        <input
          type="checkbox"
          checked={question.required}
          onChange={(event) => set({ required: event.target.checked })}
        />
        {t('builder.required')}
      </label>
      {isChoice(question.type) && (
        <Options options={question.options} onChange={(options) => set({ options })} />
      )}
      {question.type === 'SCALE' && (
        <div className="grid">
          {(['scaleMin', 'scaleMax'] as const).map((key) => (
            <label key={key} className="field">
              {t(`builder.${key}`)}
              <input
                type="number"
                min={0}
                step={1}
                value={question[key] ?? ''}
                onChange={(event) => {
                  const value = event.target.valueAsNumber;
                  set({ [key]: Number.isInteger(value) ? value : null });
                }}
              />
            </label>
          ))}
        </div>
      )}
      <Conditions
        conditions={question.conditions}
        above={above}
        onChange={(conditions) => set({ conditions })}
      />
    </>
  );
}

function Options({ options, onChange }: {
  options: QuestionOption[];
  onChange: (options: QuestionOption[]) => void;
}) {
  const { t } = useTranslation();
  const set = (index: number, change: Partial<QuestionOption>) =>
    onChange(options.map((option, i) => (i === index ? { ...option, ...change } : option)));

  return (
    <fieldset className="rows">
      <legend>{t('builder.options')}</legend>
      <p className="hint">{t('builder.negativeHint')}</p>
      {options.map((option, index) => (
        <div key={option.value} className="option-row">
          {(['ru', 'kk'] as const).map((locale) => {
            const label = t(locale === 'ru' ? 'builder.optionRu' : 'builder.optionKk', {
              number: index + 1,
            });
            return (
              <input
                key={locale}
                lang={locale}
                maxLength={300}
                aria-label={label}
                placeholder={label}
                value={option[locale]}
                onChange={(event) => set(index, { [locale]: event.target.value })}
              />
            );
          })}
          <label className="choice">
            <input
              type="checkbox"
              checked={option.negative ?? false}
              onChange={(event) => set(index, { negative: event.target.checked })}
            />
            {t('builder.negative')}
          </label>
          <button
            type="button"
            className="button ghost"
            aria-label={`${t('builder.remove')}: ${option.ru || index + 1}`}
            onClick={() => onChange(options.filter((_, i) => i !== index))}
          >
            {t('builder.remove')}
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="button secondary"
          disabled={options.length >= MAX_OPTIONS}
          onClick={() => onChange([...options, newOption()])}
        >
          {t('builder.addOption')}
        </button>
      </div>
    </fieldset>
  );
}

const MAX_CONDITIONS = 10;

function Conditions({ conditions, above, onChange }: {
  conditions: QuestionCondition[];
  above: TemplateQuestion[];
  onChange: (conditions: QuestionCondition[]) => void;
}) {
  const { t } = useTranslation();
  const { pick, locale } = useLocale();
  const sources = above.filter((question) => conditionOperators(question.type).length > 0);
  const nearest = sources.at(-1);
  const replace = (index: number, condition: QuestionCondition) =>
    onChange(conditions.map((item, i) => (i === index ? condition : item)));

  return (
    <fieldset className="rows">
      <legend>{t('builder.conditions')}</legend>
      <p className="hint">{t(nearest ? 'builder.conditionsHint' : 'builder.conditionsNone')}</p>
      {conditions.map((condition, index) => {
        const source = sources.find((question) => question.id === condition.sourceQuestionId);
        return (
          <div key={index} className="condition-row">
            <select
              aria-label={t('builder.source')}
              value={source?.id ?? ''}
              onChange={(event) => {
                const next = sources.find((question) => question.id === event.target.value);
                if (next) replace(index, conditionOn(next));
              }}
            >
              {/* Источник удалён или стоит ниже: просим выбрать другой */}
              {!source && <option value="">{t('registry.choose')}</option>}
              {sources.map((question) => (
                <option key={question.id} value={question.id}>
                  {above.indexOf(question) + 1}. {pick(question) || t('builder.untitled')}
                </option>
              ))}
            </select>
            {source && (
              <>
                <select
                  aria-label={t('builder.operator')}
                  value={condition.operator}
                  onChange={(event) =>
                    replace(index, {
                      ...condition,
                      operator: event.target.value as QuestionCondition['operator'],
                    })
                  }
                >
                  {conditionOperators(source.type).map((operator) => (
                    <option key={operator} value={operator}>
                      {t(`operator.${operator}`)}
                    </option>
                  ))}
                </select>
                {isChoice(source.type) ? (
                  <select
                    aria-label={t('builder.value')}
                    value={String(condition.value)}
                    onChange={(event) => replace(index, { ...condition, value: event.target.value })}
                  >
                    {!source.options.some((option) => option.value === condition.value) && (
                      <option value={String(condition.value)}>{t('registry.choose')}</option>
                    )}
                    {source.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option[locale] || t('builder.untitled')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    aria-label={t('builder.value')}
                    min={source.scaleMin ?? 0}
                    max={source.scaleMax ?? 10}
                    value={condition.value}
                    onChange={(event) =>
                      replace(index, { ...condition, value: event.target.valueAsNumber || 0 })
                    }
                  />
                )}
              </>
            )}
            <button
              type="button"
              className="button ghost"
              aria-label={`${t('builder.remove')}: ${t('builder.conditions')} ${index + 1}`}
              onClick={() => onChange(conditions.filter((_, i) => i !== index))}
            >
              {t('builder.remove')}
            </button>
          </div>
        );
      })}
      {nearest && (
        <div>
          <button
            type="button"
            className="button secondary"
            disabled={conditions.length >= MAX_CONDITIONS}
            onClick={() => onChange([...conditions, conditionOn(nearest)])}
          >
            {t('builder.addCondition')}
          </button>
        </div>
      )}
    </fieldset>
  );
}
