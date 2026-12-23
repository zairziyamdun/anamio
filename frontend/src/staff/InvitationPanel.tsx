import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { Notice } from '../ui/Notice';

interface Props {
  invitation: components['schemas']['InvitationDto'];
  patient: string;
  onSent: () => void;
  onClose: () => void;
}

export function InvitationPanel({ invitation, patient, onSent, onClose }: Props) {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'busy' | 'started' | 'disabled' | 'failed'>('idle');

  async function startDemo() {
    setState('busy');
    try {
      const { response } = await api.POST('/api/demo/start', {
        body: { token: invitation.bindToken },
      });
      setState(response.ok ? 'started' : response.status === 404 ? 'disabled' : 'failed');
      if (response.ok) onSent();
    } catch {
      setState('failed');
    }
  }

  return (
    <section className="card">
      <h2>
        {t('invitation.title')}: {patient}
      </h2>
      {invitation.botUrl ? (
        <>
          <p>{t('invitation.scan')}</p>
          <QRCodeSVG value={invitation.botUrl} size={220} marginSize={2} title={t('invitation.title')} />
          <a href={invitation.botUrl} target="_blank" rel="noreferrer">
            {invitation.botUrl}
          </a>
        </>
      ) : (
        <>
          {state === 'started' && <Notice tone="success" title={t('invitation.started')} />}
          {state === 'disabled' && <Notice tone="error" title={t('invitation.noTelegram')} />}
          {state === 'failed' && <Notice tone="error" title={t('error.unknown')} />}
          {(state === 'idle' || state === 'busy' || state === 'failed') && (
            <>
              <p>{t('invitation.demo')}</p>
              <button
                type="button"
                className="button primary"
                disabled={state === 'busy'}
                onClick={() => void startDemo()}
              >
                {t('invitation.startDemo')}
              </button>
            </>
          )}
        </>
      )}
      <p className="hint">{t('invitation.once')}</p>
      <div>
        <button type="button" className="button ghost" onClick={onClose}>
          {t('invitation.close')}
        </button>
      </div>
    </section>
  );
}
