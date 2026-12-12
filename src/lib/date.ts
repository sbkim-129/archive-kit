/** 오늘 날짜(한국 시간 기준)를 "YYYY-MM-DD"로. 서버(UTC)와 브라우저가 같은 날로 센다. */
function todayInSeoul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

/** "YYYY-MM-DD"(뒤에 시각이 붙어 있어도 날짜만 본다)를 날짜 단위 숫자로. */
function dayNumber(date: string): number {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

/** 시작일부터 지난 날수. 시작일 당일이 D+0, 다음 날이 D+1. 날짜는 한국 시간 기준. */
export function dDay(startDate: string | null): number | null {
  if (!startDate) return null;
  const days = dayNumber(todayInSeoul()) - dayNumber(startDate);
  return Number.isFinite(days) ? days : null;
}
