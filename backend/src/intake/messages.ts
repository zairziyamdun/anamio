import { CLINIC_TIME_ZONE, type Locale } from '@anamio/shared';

const formatStart = (startsAt: Date) =>
  new Intl.DateTimeFormat('ru', {
    timeZone: CLINIC_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(startsAt);

/** Сообщения пациенту. Медицинских данных в них быть не должно. */
export const messages = {
  link: (locale: Locale, startsAt: Date, url: string) =>
    ({
      ru: `Приём ${formatStart(startsAt)}. Заполните, пожалуйста, анкету до начала приёма:\n${url}`,
      kk: `Қабылдау ${formatStart(startsAt)}. Қабылдау басталғанға дейін сауалнаманы толтырыңыз:\n${url}`,
    })[locale],
  code: (locale: Locale, code: string, minutes: number) =>
    ({
      ru: `Код для входа в анкету: ${code}\nДействует ${minutes} минут. Никому его не сообщайте.`,
      kk: `Сауалнамаға кіру коды: ${code}\n${minutes} минут жарамды. Оны ешкімге айтпаңыз.`,
    })[locale],
  /** Язык пациента неизвестен: ссылка не подошла */
  unknownStart:
    'Ссылка недействительна или уже использована. Попросите новый QR-код в регистратуре.\n\n' +
    'Сілтеме жарамсыз немесе бұрын қолданылған. Тіркеу бөлімінен жаңа QR-код сұраңыз.',
};
