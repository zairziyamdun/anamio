import type { IntakeSummary, QuestionTag, SummaryItem } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';

const TONES = { REPORTED: 'clinical', NOT_STATED: 'warning', DENIED: 'info' } as const;
const SECTIONS = ['COMPLAINT', 'HISTORY', 'OTHER'] as const;

/** Сводка анкеты для врача: аллергии и препараты всегда первыми. */
export function SummaryView({ summary }: { summary: IntakeSummary }) {
  const { t } = useTranslation();
  const tagged = (tag: QuestionTag) => summary.items.filter((item) => item.tag === tag);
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

function Items({ items }: { items: SummaryItem[] }) {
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
