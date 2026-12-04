/**
 * Pure function to compute late return fines based on calendar days overdue.
 *
 * @param dueDate - Scheduled due date
 * @param returnDate - Actual return date
 * @param ratePerDay - Fine charged per overdue day (defaults to 1.0)
 * @returns Computed fine amount rounded to 2 decimal places (0 if returned on or before dueDate)
 */
export function calculateFine(
  dueDate: Date | string,
  returnDate: Date | string,
  ratePerDay: number = 1,
): number {
  const due = dueDate instanceof Date ? dueDate : new Date(dueDate);
  const returned = returnDate instanceof Date ? returnDate : new Date(returnDate);

  if (Number.isNaN(due.getTime()) || Number.isNaN(returned.getTime())) {
    throw new Error('Invalid date provided to calculateFine');
  }

  if (typeof ratePerDay !== 'number' || Number.isNaN(ratePerDay) || ratePerDay < 0) {
    throw new Error('ratePerDay must be a non-negative number');
  }

  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const dueUtcDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const returnUtcDay = Date.UTC(
    returned.getUTCFullYear(),
    returned.getUTCMonth(),
    returned.getUTCDate(),
  );

  const overdueDays = Math.floor((returnUtcDay - dueUtcDay) / MS_PER_DAY);

  if (overdueDays <= 0) {
    return 0;
  }

  return Number((overdueDays * ratePerDay).toFixed(2));
}

