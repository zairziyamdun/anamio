import { clinicDate, isDate } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useLocale } from '../i18n/use-locale';
import { Icon } from '../ui/icons';

/** Выбранный день живёт в адресе: его сохраняют «Назад» и перезагрузка. */
export function useDay(): [string, (date: string) => void] {
  const [params, setParams] = useSearchParams();
  const value = params.get('date');
  return [
    isDate(value) ? value : clinicDate(),
    (date) => setParams({ date }, { replace: true }),
  ];
}

function shiftDay(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function DayPicker({ date, onChange, reload }: {
  date: string;
  onChange: (date: string) => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  const { formatDay } = useLocale();
  const today = clinicDate();
  const step = (days: number, label: string) => (
    <button
      type="button"
      className="button ghost icon-button"
      aria-label={label}
      onClick={() => onChange(shiftDay(date, days))}
    >
      <Icon name="chevron" />
    </button>
  );
  return (
    <div className="day">
      <h2 aria-live="polite">{formatDay(date)}</h2>
      <div className="day-picker">
        {step(-1, t('staff.previousDay'))}
        <input
          type="date"
          aria-label={t('staff.date')}
          value={date}
          onChange={(event) => isDate(event.target.value) && onChange(event.target.value)}
        />
        {step(1, t('staff.nextDay'))}
      </div>
      <button
        type="button"
        className="button secondary"
        disabled={date === today}
        onClick={() => onChange(today)}
      >
        {t('staff.today')}
      </button>
      <button
        type="button"
        className="button ghost icon-button"
        aria-label={t('staff.refresh')}
        title={t('staff.refresh')}
        onClick={reload}
      >
        <Icon name="refresh" />
      </button>
    </div>
  );
}
