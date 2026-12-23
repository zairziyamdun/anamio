import { clinicDate, isDate } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

/** Выбранный день живёт в адресе: его сохраняют «Назад» и перезагрузка. */
export function useDay(): [string, (date: string) => void] {
  const [params, setParams] = useSearchParams();
  const value = params.get('date');
  return [
    isDate(value) ? value : clinicDate(),
    (date) => setParams({ date }, { replace: true }),
  ];
}

export function DayPicker({ date, onChange, reload }: {
  date: string;
  onChange: (date: string) => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="toolbar">
      <label className="field">
        {t('staff.date')}
        <input
          type="date"
          value={date}
          onChange={(event) => isDate(event.target.value) && onChange(event.target.value)}
        />
      </label>
      <button type="button" className="button secondary" onClick={reload}>
        {t('staff.refresh')}
      </button>
    </div>
  );
}
