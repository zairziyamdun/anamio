import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../../api/client';
import { useLocale } from '../../i18n/use-locale';
import { LoadState } from '../LoadState';
import { useLoad } from '../use-load';
import { TemplateEditor } from './TemplateEditor';
import { TemplatePreview } from './TemplatePreview';

export function TemplateVersionPage() {
  const { id = '' } = useParams();
  return <Version key={id} id={id} />;
}

function Version({ id }: { id: string }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { data, status, reload } = useLoad(
    useCallback(() => api.GET('/api/templates/versions/{id}', { params: { path: { id } } }), [id]),
    { onFocus: false },
  );

  return (
    <>
      <Link to="/staff/templates">← {t('builder.back')}</Link>
      {!data && <LoadState status={status} reload={reload} />}
      {data?.status === 'DRAFT' && (
        <TemplateEditor key={data.updatedAt} version={data} reload={reload} />
      )}
      {data?.status === 'PUBLISHED' && (
        <>
          <h1>{locale === 'kk' ? data.titleKk : data.titleRu}</h1>
          <p>{t('builder.published', { number: data.number })}</p>
          <TemplatePreview questions={data.questions} />
        </>
      )}
    </>
  );
}
