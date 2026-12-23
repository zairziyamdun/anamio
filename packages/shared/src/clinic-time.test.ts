import { describe, expect, it } from 'vitest';
import { clinicDate, clinicDayRange, clinicMoment } from './clinic-time.js';

describe('время клиники', () => {
  it('переходит на новую дату в полночь по Казахстану', () => {
    expect(clinicDate(new Date('2026-12-23T18:59:59Z'))).toBe('2026-12-23');
    expect(clinicDate(new Date('2026-12-23T19:00:00Z'))).toBe('2026-12-24');
  });

  it('переводит время клиники в UTC', () => {
    expect(clinicMoment('2026-12-24', '09:30').toISOString()).toBe('2026-12-24T04:30:00.000Z');
    const { start, end } = clinicDayRange('2026-12-24');
    expect([start.toISOString(), end.toISOString()]).toEqual([
      '2026-12-23T19:00:00.000Z',
      '2026-12-24T19:00:00.000Z',
    ]);
  });
});
