import { describe, expect, it } from 'vitest';
import { formatDateTime } from './format';

describe('formatDateTime', () => {
  it('пишет месяц словом на обоих языках и по времени клиники', () => {
    const moment = '2026-12-23T20:30:00.000Z';
    expect(formatDateTime(moment, 'ru')).toBe('24 декабря, 01:30');
    expect(formatDateTime(moment, 'kk')).toBe('24 желтоқсан, 01:30');
  });
});
