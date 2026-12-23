import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  label: string;
  /** Что произойдёт: показываем до необратимого действия */
  question: string;
  tone?: 'primary' | 'ghost';
  disabled?: boolean;
  onConfirm: () => void;
}

export function ConfirmButton({ label, question, tone = 'ghost', disabled, onConfirm }: Props) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);

  if (!asking || disabled) {
    return (
      <button
        type="button"
        className={`button ${tone}`}
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  }
  return (
    <div role="group" aria-label={question} className="confirm">
      <p>{question}</p>
      <div className="actions">
        <button
          type="button"
          className="button primary"
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          {label}
        </button>
        <button
          type="button"
          className="button secondary"
          autoFocus
          onClick={() => setAsking(false)}
        >
          {t('builder.cancel')}
        </button>
      </div>
    </div>
  );
}
