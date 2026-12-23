import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { useLocale } from '../i18n/use-locale';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/icons';
import { Notice } from '../ui/Notice';
import { Avatar } from './Avatar';
import { CreateAppointment } from './CreateAppointment';
import { DayPicker, useDay } from './DayPicker';
import { IntakeStatus } from './IntakeStatus';
import { InvitationPanel } from './InvitationPanel';
import { LoadState } from './LoadState';
import { PageHeader } from './PageHeader';
import { Schedule } from './Schedule';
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
      <PageHeader title={t('staff.registry')} text={t('staff.registryHint')}>
        <button type="button" className="button primary" onClick={() => setCreating(true)}>
          <Icon name="plus" />
          {t('registry.create')}
        </button>
      </PageHeader>
      <DayPicker date={date} onChange={setDate} reload={reload} />
      {error && <Notice tone="error" title={error} />}
      {!data && <LoadState status={status} reload={reload} />}
      {data && (
        <Schedule
          appointments={data}
          row={(appointment) => (
            <div className="visit">
              <time dateTime={appointment.startsAt}>{formatTime(appointment.startsAt)}</time>
              <Avatar name={appointment.patient.fullName} />
              <span className="visit-main">
                <strong>{appointment.patient.fullName}</strong>
                <span className="hint">
                  {appointment.doctor.fullName}
                  {appointment.doctor.specialty &&
                    ` · ${t(`specialty.${appointment.doctor.specialty}`)}`}
                  {appointment.linkSent && ` · ${t('registry.linkSent')}`}
                </span>
              </span>
              <IntakeStatus status={appointment.intakeStatus} />
              <span className="visit-action">
                {(appointment.intakeStatus === 'NOT_STARTED' ||
                  appointment.intakeStatus === 'IN_PROGRESS') && (
                  <button
                    type="button"
                    className="button secondary"
                    aria-label={`${t('registry.invite')}: ${appointment.patient.fullName}`}
                    onClick={() => void invite(appointment)}
                  >
                    <Icon name="qr" />
                    {t('registry.invite')}
                  </button>
                )}
              </span>
            </div>
          )}
        />
      )}
      {creating && (
        <Dialog title={t('registry.create')} onClose={() => setCreating(false)}>
          <CreateAppointment
            date={date}
            onCreated={(appointment, day) => {
              setCreating(false);
              setDate(day);
              void invite(appointment);
            }}
          />
        </Dialog>
      )}
      {invitation && (
        <Dialog
          key={invitation.bindToken}
          title={`${t('invitation.title')}: ${invitation.patient}`}
          onClose={() => setInvitation(null)}
        >
          <InvitationPanel invitation={invitation} onSent={reload} />
        </Dialog>
      )}
    </>
  );
}
