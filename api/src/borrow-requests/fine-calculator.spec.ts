import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when book is returned on time (on or before dueDate)', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const sameDayReturn = new Date('2026-12-10T18:30:00.000Z');
    const earlyReturn = new Date('2026-12-08T12:00:00.000Z');

    expect(calculateFine(dueDate, sameDayReturn, 2)).toBe(0);
    expect(calculateFine(dueDate, earlyReturn, 2)).toBe(0);
  });

  it('calculates the correct fine for a late return', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const lateReturn = new Date('2026-12-15T10:00:00.000Z'); // 5 days late

    expect(calculateFine(dueDate, lateReturn, 1.5)).toBe(7.5);
    expect(calculateFine(dueDate, lateReturn)).toBe(5);
  });

  it('throws on invalid dates or negative ratePerDay', () => {
    const validDate = new Date('2026-12-10T00:00:00.000Z');
    expect(() => calculateFine('invalid-date', validDate, 1)).toThrow();
    expect(() => calculateFine(validDate, validDate, -2)).toThrow();
  });
});

