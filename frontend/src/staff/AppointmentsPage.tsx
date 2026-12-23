import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useLocale } from '../i18n/use-locale';
import { DayPicker, useDay } from './DayPicker';
import { IntakeStatus } from './IntakeStatus';
import { LoadState } from './LoadState';
import { useLoad } from './use-load';

export function AppointmentsPage() {
  const { t } = useTranslation();
  const { formatTime } = useLocale();
  const [date, setDate] = useDay();
  const { data, status, reload } = useLoad(
    useCallback(() => api.GET('/api/doctor/appointments', { params: { query: { date } } }), [date]),
  );

  return (
    <>
      <h1>{t('staff.appointments')}</h1>
      <DayPicker date={date} onChange={setDate} reload={reload} />
      {!data && <LoadState status={status} reload={reload} />}
      {data?.length === 0 && <p>{t('staff.empty')}</p>}
      <ul className="list">
        {data?.map((appointment) => (
          <li key={appointment.id}>
            <Link className="list-row" to={`${appointment.id}?date=${date}`}>
              <time dateTime={appointment.startsAt}>{formatTime(appointment.startsAt)}</time>
              <span className="list-main">{appointment.patient.fullName}</span>
              <IntakeStatus status={appointment.intakeStatus} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
