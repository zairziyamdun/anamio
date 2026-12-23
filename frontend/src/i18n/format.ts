import { CLINIC_TIME_ZONE, clinicDate, type Locale } from '@anamio/shared';

/** В браузерах часто нет казахских названий месяцев: вместо них выходит «M12». */
const MONTHS: Record<Locale, string[]> = {
  ru: [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ],
  kk: [
    'қаңтар',
    'ақпан',
    'наурыз',
    'сәуір',
    'мамыр',
    'маусым',
    'шілде',
    'тамыз',
    'қыркүйек',
    'қазан',
    'қараша',
    'желтоқсан',
  ],
};

const WEEKDAYS: Record<Locale, string[]> = {
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  kk: ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'],
};

const time = new Intl.DateTimeFormat('ru', {
  timeZone: CLINIC_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

/** Время клиники, ЧЧ:ММ. */
export const formatTime = (moment: string): string => time.format(new Date(moment));

/** День, месяц и время клиники: «24 декабря, 09:00». */
export function formatDateTime(moment: string, locale: Locale): string {
  const [, month, day] = clinicDate(new Date(moment)).split('-').map(Number);
  return `${day} ${MONTHS[locale][(month ?? 1) - 1]}, ${formatTime(moment)}`;
}

/** День недели и дата без времени: YYYY-MM-DD → «четверг, 24 декабря». */
export function formatDay(date: string, locale: Locale): string {
  const day = new Date(`${date}T00:00:00Z`);
  return `${WEEKDAYS[locale][day.getUTCDay()]}, ${day.getUTCDate()} ${MONTHS[locale][day.getUTCMonth()]}`;
}

/** Дата без времени: YYYY-MM-DD → ДД.ММ.ГГГГ */
export const formatDate = (date: string): string => date.split('-').reverse().join('.');
