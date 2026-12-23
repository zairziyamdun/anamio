/**
 * Время клиники. С 2024 года весь Казахстан живёт по UTC+5; фиксированное смещение
 * не зависит от того, обновлена ли база часовых поясов на устройстве.
 */
export const CLINIC_TIME_ZONE = 'Etc/GMT-5';
const OFFSET = '+05:00';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Настоящая дата в виде YYYY-MM-DD: 2026-02-30 не подходит. */
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Дата в клинике в виде YYYY-MM-DD. */
export function clinicDate(moment: Date = new Date()): string {
  return new Date(moment.getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Момент по дате и времени клиники. */
export function clinicMoment(date: string, time = '00:00'): Date {
  return new Date(`${date}T${time}:00${OFFSET}`);
}

/** Границы суток: от начала включительно до конца, не включая его. */
export function clinicDayRange(date: string): { start: Date; end: Date } {
  const start = clinicMoment(date);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}
