import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api/client';
import type { components } from '../../api/schema';
import { useLocale } from '../../i18n/use-locale';
import { Notice } from '../../ui/Notice';
import { LoadState } from '../LoadState';
import { PageHeader } from '../PageHeader';
import { useLoad } from '../use-load';

type Specialty = components['schemas']['Specialty'];
type VersionInfo = components['schemas']['VersionInfoDto'];

const loadTemplates = () => api.GET('/api/templates');

export function TemplatesPage() {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const navigate = useNavigate();
  const { data, status, reload } = useLoad(loadTemplates);
  const [error, setError] = useState<string | null>(null);

  async function createDraft(specialty: Specialty, empty: boolean) {
    setError(null);
    try {
      const { data: draft, response } = await api.POST('/api/templates/{specialty}/draft', {
        params: { path: { specialty } },
        body: { empty },
      });
      if (draft) await navigate(draft.id);
      else setError(t(response.status === 409 ? 'templates.draftExists' : 'error.unknown'));
    } catch {
      setError(t('error.network'));
    }
  }

  const info = (version: VersionInfo, date: string) => ({
    number: version.number,
    count: version.questionCount,
    date: formatDateTime(date),
  });

  return (
    <>
      <PageHeader title={t('staff.templates')} text={t('templates.description')} />
      {error && <Notice tone="error" title={error} />}
      {!data && <LoadState status={status} reload={reload} />}
      <div className="templates">
        {data?.map(({ specialty, published, draft }) => (
          <section key={specialty} className="card" aria-labelledby={specialty}>
            <h2 id={specialty}>{t(`specialty.${specialty}`)}</h2>
            {published?.publishedAt ? (
              <p>{t('templates.version', info(published, published.publishedAt))}</p>
            ) : (
              <Notice tone="warning" title={t('templates.noVersion')} />
            )}
            {draft && <p>{t('templates.draft', info(draft, draft.updatedAt))}</p>}
            <div className="actions">
              {draft && (
                <Link className="button secondary" to={draft.id}>
                  {t('templates.edit')}
                </Link>
              )}
              {!draft && published && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => void createDraft(specialty, false)}
                >
                  {t('templates.create')}
                </button>
              )}
              {!draft && (
                <button
                  type="button"
                  className="button ghost"
                  onClick={() => void createDraft(specialty, true)}
                >
                  {t('templates.createEmpty')}
                </button>
              )}
              {published && (
                <Link className="button ghost" to={published.id}>
                  {t('templates.open')}
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
