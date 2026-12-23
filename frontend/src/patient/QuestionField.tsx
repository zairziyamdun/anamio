import { type AnswerValue, MAX_TEXT_LENGTH } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/use-locale';
import type { IntakeForm } from './draft-store';

type Question = IntakeForm['questions'][number];

interface Props {
  question: Question;
  value: AnswerValue | undefined;
  /** id заголовка и ошибки для программ чтения с экрана */
  labelledBy: string;
  describedBy?: string;
  onChange: (value: AnswerValue | null) => void;
}

export function QuestionField({ question, value, labelledBy, describedBy, onChange }: Props) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const aria = { 'aria-labelledby': labelledBy, 'aria-describedby': describedBy };

  switch (question.type) {
    case 'TEXT':
      return (
        <textarea
          {...aria}
          rows={5}
          maxLength={MAX_TEXT_LENGTH}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value || null)}
        />
      );

    case 'DATE':
      return (
        <input
          {...aria}
          type="date"
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value || null)}
        />
      );

    case 'SCALE': {
      const min = question.scaleMin ?? 0;
      const max = question.scaleMax ?? 10;
      return (
        <div role="radiogroup" {...aria} className="scale">
          {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((step) => (
            <label key={step} className="choice">
              <input
                type="radio"
                name={question.id}
                checked={value === step}
                onChange={() => onChange(step)}
              />
              {step}
            </label>
          ))}
        </div>
      );
    }

    case 'SINGLE_CHOICE':
      return (
        <div role="radiogroup" {...aria} className="choices">
          {question.options.map((option) => (
            <label key={option.value} className="choice">
              <input
                type="radio"
                name={question.id}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
              />
              {option[locale]}
            </label>
          ))}
        </div>
      );

    case 'MULTIPLE_CHOICE': {
      const chosen = Array.isArray(value) ? value : [];
      const isNegative = (item: string) =>
        question.options.some((option) => option.value === item && option.negative);
      const toggle = (item: string) => {
        if (chosen.includes(item)) return chosen.filter((other) => other !== item);
        // «Нет» снимает остальные варианты, а любой другой вариант снимает «нет»
        return isNegative(item) ? [item] : [...chosen.filter((other) => !isNegative(other)), item];
      };
      return (
        <div role="group" {...aria} className="choices">
          <p className="hint">{t('form.multiple')}</p>
          {question.options.map((option) => (
            <label key={option.value} className="choice">
              <input
                type="checkbox"
                checked={chosen.includes(option.value)}
                onChange={() => {
                  const next = toggle(option.value);
                  onChange(next.length > 0 ? next : null);
                }}
              />
              {option[locale]}
            </label>
          ))}
        </div>
      );
    }
  }
}
