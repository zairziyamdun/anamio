import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { components } from '../api/schema';
import { Icon } from '../ui/icons';

type Appointment = components['schemas']['AppointmentDto'];

const GROUPS = ['ALL', 'SUBMITTED', 'WAITING', 'CONFIRMED'] as const;
type Group = (typeof GROUPS)[number];

function inGroup({ intakeStatus }: Appointment, group: Group) {
  if (group === 'ALL') return true;
  if (group === 'WAITING') return intakeStatus === 'NOT_STARTED' || intakeStatus === 'IN_PROGRESS';
  return intakeStatus === group;
}

/** Приёмы дня: счётчики по состоянию анкеты работают как фильтр. */
export function Schedule({ appointments, row }: {
  appointments: Appointment[];
  row: (appointment: Appointment) => ReactNode;
}) {
  const { t } = useTranslation();
  const [group, setGroup] = useState<Group>('ALL');
  const [query, setQuery] = useState('');

  if (appointments.length === 0) {
    return (
      <div className="empty">
        <Icon name="calendar" />
        <p>{t('staff.empty')}</p>
      </div>
    );
  }

  const name = query.trim().toLocaleLowerCase();
  const found = appointments.filter(
    (appointment) =>
      inGroup(appointment, group) &&
      appointment.patient.fullName.toLocaleLowerCase().includes(name),
  );

  return (
    <>
      <div role="group" aria-label={t('staff.filter')} className="counters">
        {GROUPS.map((key) => (
          <button
            key={key}
            type="button"
            className={`counter counter-${key}`}
            aria-pressed={group === key}
            onClick={() => setGroup(key)}
          >
            <strong>{appointments.filter((appointment) => inGroup(appointment, key)).length}</strong>
            <span>{t(`staff.group.${key}`)}</span>
          </button>
        ))}
      </div>
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          aria-label={t('staff.search')}
          placeholder={t('staff.search')}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {found.length > 0 ? (
        <ul className="visits">
          {found.map((appointment) => (
            <li key={appointment.id}>{row(appointment)}</li>
          ))}
        </ul>
      ) : (
        <div className="empty" role="status">
          <p>{t('staff.notFound')}</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setGroup('ALL');
              setQuery('');
            }}
          >
            {t('staff.showAll')}
          </button>
        </div>
      )}
    </>
  );
}
