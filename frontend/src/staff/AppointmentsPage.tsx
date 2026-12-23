import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useLocale } from '../i18n/use-locale';
import { Icon } from '../ui/icons';
import { Avatar } from './Avatar';
import { DayPicker, useDay } from './DayPicker';
import { IntakeStatus } from './IntakeStatus';
import { LoadState } from './LoadState';
import { PageHeader } from './PageHeader';
import { Schedule } from './Schedule';
import { useLoad } from './use-load';

export function AppointmentsPage() {
  const { t } = useTranslation();
  const { formatTime, formatDate } = useLocale();
  const [date, setDate] = useDay();
  const { data, status, reload } = useLoad(
    useCallback(() => api.GET('/api/doctor/appointments', { params: { query: { date } } }), [date]),
  );

  return (
    <>
      <PageHeader title={t('staff.appointments')} text={t('staff.appointmentsHint')} />
      <DayPicker date={date} onChange={setDate} reload={reload} />
      {!data && <LoadState status={status} reload={reload} />}
      {data && (
        <Schedule
          appointments={data}
          row={({ id, startsAt, patient, intakeStatus }) => (
            <Link className="visit" to={`${id}?date=${date}`}>
              <time dateTime={startsAt}>{formatTime(startsAt)}</time>
              <Avatar name={patient.fullName} />
              <span className="visit-main">
                <strong>{patient.fullName}</strong>
                <span className="hint">
                  {t('staff.born', { date: formatDate(patient.birthDate) })}
                </span>
              </span>
              <IntakeStatus status={intakeStatus} />
              <Icon name="chevron" />
            </Link>
          )}
        />
      )}
    </>
  );
}
