export function getChartStartDate(now: Date, period: string) {
  const startDate = new Date(now);

  switch (period) {
    case '7days':
      startDate.setDate(startDate.getDate() - 7);
      break;
    case '30days':
      startDate.setDate(startDate.getDate() - 30);
      break;
    case '6months': {
      const day = startDate.getDate();
      startDate.setDate(1);
      startDate.setMonth(startDate.getMonth() - 6);
      const lastDay = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate();
      startDate.setDate(Math.min(day, lastDay));
      break;
    }
    case '1year':
      startDate.setFullYear(startDate.getFullYear() - 1);
      break;
    default:
      startDate.setFullYear(startDate.getFullYear() - 1);
  }

  return startDate;
}
