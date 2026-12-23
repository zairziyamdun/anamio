import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../../api/client';
import { useLocale } from '../../i18n/use-locale';
import { Icon } from '../../ui/icons';
import { LoadState } from '../LoadState';
import { PageHeader } from '../PageHeader';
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
      <Link className="back" to="/staff/templates">
        <Icon name="chevron" />
        {t('builder.back')}
      </Link>
      {!data && <LoadState status={status} reload={reload} />}
      {data?.status === 'DRAFT' && (
        <TemplateEditor key={data.updatedAt} version={data} reload={reload} />
      )}
      {data?.status === 'PUBLISHED' && (
        <>
          <PageHeader
            title={locale === 'kk' ? data.titleKk : data.titleRu}
            text={t('builder.published', { number: data.number })}
          />
          <div className="stack preview">
            <TemplatePreview questions={data.questions} />
          </div>
        </>
      )}
    </>
  );
}
