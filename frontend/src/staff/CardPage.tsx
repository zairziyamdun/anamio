import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';
import { useDay } from './DayPicker';
import { LoadState } from './LoadState';
import { useLoad } from './use-load';

type Summary = components['schemas']['SummaryDto'];
type Item = components['schemas']['SummaryItemDto'];

const TONES = { REPORTED: 'clinical', NOT_STATED: 'warning', DENIED: 'info' } as const;
const SECTIONS = ['COMPLAINT', 'HISTORY', 'OTHER'] as const;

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
      <Link to={`/staff/appointments?date=${date}`}>← {t('card.back')}</Link>
      {!card && <LoadState status={status} reload={reload} />}
      {card && (
        <>
          <div>
            <h1>{card.patient.fullName}</h1>
            <p>
              {formatDateTime(card.startsAt)} ·{' '}
              {t('staff.born', { date: formatDate(card.patient.birthDate) })}
            </p>
          </div>
          {!card.summary && (
            <Notice
              tone="info"
              title={t(card.intakeStatus === null ? 'card.noIntake' : 'card.waiting')}
            />
          )}
          {card.summary && <SummaryView summary={card.summary} />}
          {card.summary && (
            <section className="card">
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
          )}
        </>
      )}
    </>
  );
}

function SummaryView({ summary }: { summary: Summary }) {
  const { t } = useTranslation();
  const tagged = (tag: Item['tag']) => summary.items.filter((item) => item.tag === tag);
  return (
    <>
      <Notice tone={TONES[summary.allergy]} title={t(`card.allergy.${summary.allergy}`)}>
        <Items items={tagged('ALLERGY')} />
      </Notice>
      <Notice tone={TONES[summary.medication]} title={t(`card.medication.${summary.medication}`)}>
        <Items items={tagged('MEDICATION')} />
      </Notice>
      {SECTIONS.filter((tag) => tagged(tag).length > 0).map((tag) => (
        <section key={tag} className="card">
          <h2>{t(`card.section.${tag}`)}</h2>
          <Items items={tagged(tag)} />
        </section>
      ))}
    </>
  );
}

function Items({ items }: { items: Item[] }) {
  const { t } = useTranslation();
  const { locale, pick } = useLocale();
  return (
    <dl className="answers">
      {items.map((item) => (
        <div key={item.questionId}>
          <dt>{pick(item)}</dt>
          <dd>{(locale === 'kk' ? item.valueKk : item.valueRu) ?? t('form.notStated')}</dd>
        </div>
      ))}
    </dl>
  );
}
