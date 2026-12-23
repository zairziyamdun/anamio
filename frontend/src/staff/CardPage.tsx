import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../api/client';
import { useLocale } from '../i18n/use-locale';
import { Icon } from '../ui/icons';
import { Notice } from '../ui/Notice';
import { Avatar } from './Avatar';
import { useDay } from './DayPicker';
import { IntakeStatus } from './IntakeStatus';
import { LoadState } from './LoadState';
import { SummaryView } from './SummaryView';
import { useLoad } from './use-load';

export function CardPage() {
  const { t } = useTranslation();
  const { formatDateTime, formatDate } = useLocale();
  const { id = '' } = useParams();
  const [date] = useDay();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: card, status, reload } = useLoad(
    useCallback(
      () => api.GET('/api/doctor/appointments/{id}', { params: { path: { id } } }),
      [id],
    ),
  );

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.POST('/api/doctor/appointments/{id}/confirm', {
        params: { path: { id } },
      });
      if (!data) setError(t('error.unknown'));
      reload();
    } catch {
      setError(t('error.network'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link className="back" to={`/staff/appointments?date=${date}`}>
        <Icon name="chevron" />
        {t('card.back')}
      </Link>
      {!card && <LoadState status={status} reload={reload} />}
      {card && (
        <>
          <header className="patient">
            <Avatar name={card.patient.fullName} />
            <div>
              <h1>{card.patient.fullName}</h1>
              <p>
                {formatDateTime(card.startsAt)} ·{' '}
                {t('staff.born', { date: formatDate(card.patient.birthDate) })}
              </p>
            </div>
            <IntakeStatus status={card.intakeStatus} />
          </header>
          {!card.summary && (
            <Notice
              tone="info"
              title={t(card.intakeStatus === null ? 'card.noIntake' : 'card.waiting')}
            />
          )}
          {card.summary && (
            <div className="split">
              <div className="stack">
                <SummaryView summary={card.summary} />
              </div>
              <section className="card split-aside">
                <h2>{t('card.decision')}</h2>
                {card.submittedAt && (
                  <p>{t('card.submitted', { date: formatDateTime(card.submittedAt) })}</p>
                )}
                {error && <Notice tone="error" title={error} />}
                {card.confirmedAt ? (
                  <Notice
                    tone="success"
                    title={t('card.confirmed', { date: formatDateTime(card.confirmedAt) })}
                  />
                ) : (
                  <>
                    <p>{t('card.confirmHint')}</p>
                    <button
                      type="button"
                      className="button primary"
                      disabled={busy}
                      onClick={() => void confirm()}
                    >
                      {t(busy ? 'card.confirming' : 'card.confirm')}
                    </button>
                  </>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
