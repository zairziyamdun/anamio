import { clinicMoment, type Locale } from '@anamio/shared';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';
import { useLoad } from './use-load';

type Appointment = components['schemas']['AppointmentDto'];

const loadDoctors = () => api.GET('/api/doctors');
const loadPatients = () => api.GET('/api/patients');

interface Props {
  date: string;
  onCreated: (appointment: Appointment, date: string) => void;
  onClose: () => void;
}

export function CreateAppointment({ date, onCreated, onClose }: Props) {
  const { t } = useTranslation();
  const { formatDate } = useLocale();
  const doctors = useLoad(loadDoctors);
  const patients = useLoad(loadPatients);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const day = field('date');
    const startsAt = clinicMoment(day, field('time'));
    if (startsAt <= new Date()) {
      setError(t('registry.past'));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { data, response } = await api.POST('/api/appointments', {
        body: {
          doctorId: field('doctorId'),
          startsAt: startsAt.toISOString(),
          ...(isNew
            ? {
                patient: {
                  fullName: field('fullName'),
                  birthDate: field('birthDate'),
                  phone: field('phone'),
                  locale: field('locale') as Locale,
                },
              }
            : { patientId: field('patientId') }),
        },
      });
      if (data) onCreated(data, day);
      else setError(t(response.status === 409 ? 'registry.noTemplate' : 'registry.failed'));
    } catch {
      setError(t('error.network'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={(event) => void create(event)}>
      <h2>{t('registry.create')}</h2>
      {error && <Notice tone="error" title={error} />}
      <div className="grid">
        <label className="field">
          {t('staff.doctor')}
          <select name="doctorId" required defaultValue="" key={doctors.data ? 'ready' : 'empty'}>
            <option value="" disabled>
              {t('registry.choose')}
            </option>
            {doctors.data?.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.fullName}
                {doctor.specialty && ` — ${t(`specialty.${doctor.specialty}`)}`}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t('staff.date')}
          <input name="date" type="date" required defaultValue={date} />
        </label>
        <label className="field">
          {t('staff.time')}
          <input name="time" type="time" required />
        </label>
      </div>
      <div className="choices choices-inline">
        <label className="choice">
          <input type="radio" name="kind" checked={!isNew} onChange={() => setIsNew(false)} />
          {t('registry.existing')}
        </label>
        <label className="choice">
          <input type="radio" name="kind" checked={isNew} onChange={() => setIsNew(true)} />
          {t('registry.newPatient')}
        </label>
      </div>
      {isNew ? (
        <div className="grid">
          <label className="field">
            {t('registry.fullName')}
            <input name="fullName" required maxLength={200} autoComplete="off" />
          </label>
          <label className="field">
            {t('registry.birthDate')}
            <input name="birthDate" type="date" required />
          </label>
          <label className="field">
            {t('registry.phone')}
            <input
              name="phone"
              type="tel"
              required
              pattern="\+\d{11,15}"
              title={t('registry.phoneHint')}
              placeholder="+70000000001"
              autoComplete="off"
            />
          </label>
          <label className="field">
            {t('registry.locale')}
            <select name="locale" defaultValue="ru">
              <option value="ru">Русский</option>
              <option value="kk">Қазақша</option>
            </select>
          </label>
        </div>
      ) : (
        <label className="field">
          {t('staff.patient')}
          <select name="patientId" required defaultValue="" key={patients.data ? 'ready' : 'empty'}>
            <option value="" disabled>
              {t('registry.choose')}
            </option>
            {patients.data?.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.fullName}, {formatDate(patient.birthDate)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="actions">
        <button type="submit" className="button primary" disabled={busy}>
          {t('registry.submit')}
        </button>
        <button type="button" className="button ghost" onClick={onClose}>
          {t('invitation.close')}
        </button>
      </div>
    </form>
  );
}
