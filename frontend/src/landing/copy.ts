import type { Locale } from '@anamio/shared';
import { useLocale } from '../i18n/use-locale';
import { copyKk } from './copy.kk';
import { copyRu, type LandingCopy } from './copy.ru';

const COPY: Record<Locale, LandingCopy> = { ru: copyRu, kk: copyKk };

/** Тексты главной страницы. Отдельно от общего словаря, чтобы не грузить их пациенту. */
export const useCopy = (): LandingCopy => COPY[useLocale().locale];
