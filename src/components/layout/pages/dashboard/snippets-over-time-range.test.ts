import { describe, expect, it } from 'vitest';

import { getChartStartDate } from './snippets-over-time-range.ts';

const isoDay = (date: Date) => date.toISOString().split('T')[0];
const localNoon = (year: number, month: number, day: number) => new Date(year, month, day, 12);

describe('getChartStartDate 6months', () => {
  it('clamps 31 August to 28 February in a common year', () => {
    expect(isoDay(getChartStartDate(localNoon(2025, 7, 31), '6months'))).toBe(
      isoDay(localNoon(2025, 1, 28))
    );
  });

  it('clamps 31 August to 29 February in a leap year', () => {
    expect(isoDay(getChartStartDate(localNoon(2024, 7, 31), '6months'))).toBe(
      isoDay(localNoon(2024, 1, 29))
    );
  });

  it('keeps ordinary days unchanged', () => {
    expect(isoDay(getChartStartDate(localNoon(2025, 7, 15), '6months'))).toBe(
      isoDay(localNoon(2025, 1, 15))
    );
  });

  it('keeps other periods unchanged', () => {
    expect(isoDay(getChartStartDate(localNoon(2025, 7, 31), '30days'))).toBe(
      isoDay(localNoon(2025, 7, 1))
    );
    expect(isoDay(getChartStartDate(localNoon(2025, 7, 31), '1year'))).toBe(
      isoDay(localNoon(2024, 7, 31))
    );
  });
});
