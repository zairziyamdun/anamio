import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';
import { CreateAppointment } from './CreateAppointment';
import { DayPicker, useDay } from './DayPicker';
import { IntakeStatus } from './IntakeStatus';
import { InvitationPanel } from './InvitationPanel';
import { LoadState } from './LoadState';
import { useLoad } from './use-load';

type Appointment = components['schemas']['AppointmentDto'];
type Invitation = components['schemas']['InvitationDto'];

export function RegistryPage() {
  const { t } = useTranslation();
  const { formatTime } = useLocale();
  const [date, setDate] = useDay();
  const [creating, setCreating] = useState(false);
  const [invitation, setInvitation] = useState<(Invitation & { patient: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { data, status, reload } = useLoad(
    useCallback(() => api.GET('/api/appointments', { params: { query: { date } } }), [date]),
  );

  async function invite({ id, patient }: Appointment) {
    setError(null);
    setInvitation(null);
    try {
      const result = await api.POST('/api/appointments/{id}/invitation', {
        params: { path: { id } },
      });
      if (result.data) setInvitation({ ...result.data, patient: patient.fullName });
      else setError(t(result.response.status === 409 ? 'registry.unavailable' : 'error.unknown'));
      reload();
    } catch {
      setError(t('error.network'));
    }
  }

  return (
    <>
      <h1>{t('staff.registry')}</h1>
      <DayPicker date={date} onChange={setDate} reload={reload} />
      {error && <Notice tone="error" title={error} />}
      {invitation && (
        <InvitationPanel
          key={invitation.bindToken}
          invitation={invitation}
          patient={invitation.patient}
          onSent={reload}
          onClose={() => setInvitation(null)}
        />
      )}
      {creating ? (
        <CreateAppointment
          date={date}
          onClose={() => setCreating(false)}
          onCreated={(appointment, day) => {
            setCreating(false);
            setDate(day);
            void invite(appointment);
          }}
        />
      ) : (
        <div>
          <button type="button" className="button primary" onClick={() => setCreating(true)}>
            {t('registry.create')}
          </button>
        </div>
      )}
      {!data && <LoadState status={status} reload={reload} />}
      {data?.length === 0 && <p>{t('staff.empty')}</p>}
      <ul className="list">
        {data?.map((appointment) => (
          <li key={appointment.id} className="list-row">
            <time dateTime={appointment.startsAt}>{formatTime(appointment.startsAt)}</time>
            <span className="list-main">
              {appointment.patient.fullName}
              <span className="hint">
                {appointment.doctor.fullName}
                {appointment.doctor.specialty && ` · ${t(`specialty.${appointment.doctor.specialty}`)}`}
                {appointment.linkSent && ` · ${t('registry.linkSent')}`}
              </span>
            </span>
            <IntakeStatus status={appointment.intakeStatus} />
            {(appointment.intakeStatus === 'NOT_STARTED' ||
              appointment.intakeStatus === 'IN_PROGRESS') && (
              <button
                type="button"
                className="button secondary"
                aria-label={`${t('registry.invite')}: ${appointment.patient.fullName}`}
                onClick={() => void invite(appointment)}
              >
                {t('registry.invite')}
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
