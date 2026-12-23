// 날짜 문구 (홈 결제 블록·목록 공용)
type T = (key: string, params?: Record<string, string>) => string;

/** 날짜 문구에 쓰는 값. 언어마다 필요한 것만 골라 씀 (한·일은 month, 영어는 monthShort) */
export const dateParams = (date: Date, t: T): Record<string, string> => ({
  year: String(date.getFullYear()),
  month: String(date.getMonth() + 1),
  monthShort: t("upcomingPayments.monthShort").split(",")[date.getMonth()] ?? "",
  day: String(date.getDate()),
  weekday: t("home.list.weekdays").split(",")[date.getDay()] ?? "",
});

/** "D-2" / "오늘 결제" */
export const ddayLabel = (daysUntil: number, t: T): string =>
  daysUntil === 0
    ? t("home.route.todayPayment")
    : t("home.route.dDay", { days: String(daysUntil) });
