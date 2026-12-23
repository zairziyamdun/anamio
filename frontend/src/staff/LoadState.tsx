import { useTranslation } from 'react-i18next';
import { Notice } from '../ui/Notice';

export function LoadState({ status, reload }: { status?: number; reload: () => void }) {
  const { t } = useTranslation();
  if (status === undefined) {
    return <div role="status" aria-label={t('loading')} className="skeleton" />;
  }
  return (
    <Notice tone="error" title={t(status === 0 ? 'error.network' : 'error.unknown')}>
      <button type="button" className="button secondary" onClick={reload}>
        {t('retry')}
      </button>
    </Notice>
  );
}
