import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './icons';

/** Модальное окно: фокус внутри, Escape закрывает, затем фокус возвращается к кнопке. */
export function Dialog({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const root = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = root.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={root}
      className="dialog"
      aria-labelledby={titleId}
      onClose={() => {
        // Окно могли закрыть и тут же открыть снова: так делает StrictMode
        if (root.current && !root.current.open) onClose();
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="button ghost icon-button"
          aria-label={t('invitation.close')}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
