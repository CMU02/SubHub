// 이번 달 달력. 결제일은 예시 구독의 날짜에서 읽어 구독 색으로 표시함
import type { LandingCopy } from "@/content/landing";
import type { Locale } from "@/content/locales";
import { SERVICES, TODAY } from "@/content/services";

const DAYS_IN_WEEK = 7;

export function Calendar({ copy, locale }: { copy: LandingCopy["reminders"]; locale: Locale }) {
  const [year, month, today] = TODAY.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // 매달 같은 날 결제되므로 날짜만 봄
  const paydays = new Map(SERVICES[locale].map((s) => [Number(s.date.slice(8)), s]));

  const cells = Array.from({ length: firstWeekday + lastDay }, (_, i) => i - firstWeekday + 1);
  const weeks = Array.from({ length: Math.ceil(cells.length / DAYS_IN_WEEK) }, (_, w) =>
    cells.slice(w * DAYS_IN_WEEK, (w + 1) * DAYS_IN_WEEK),
  );

  return (
    <div className="rounded-[20px] bg-surface px-3 pt-4 pb-3 lg:rounded-dialog lg:px-[15px] lg:pt-5 lg:pb-5">
      <table className="w-full table-fixed border-separate border-spacing-0 text-center">
        <caption className="px-1 pb-3 text-left text-[17px] leading-[24px] font-semibold lg:px-2 lg:pb-5 lg:text-[23px] lg:leading-[34px]">
          {copy.month}
        </caption>
        <thead>
          <tr className="text-[12px] leading-[16px] text-ink-2 lg:text-[16px] lg:leading-[23px]">
            {copy.weekdays.map((day, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 요일은 순서가 바뀌지 않고, 영어는 같은 글자가 있음
              <th key={i} scope="col" className="pb-1.5 font-normal lg:pb-2.5">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const service = paydays.get(day);
                const tone =
                  day === today
                    ? "bg-brand text-on-brand font-semibold"
                    : service
                      ? "text-ink font-semibold"
                      : day < today
                        ? "text-ink-3"
                        : "text-ink";
                return (
                  <td key={day} className="p-0 pb-1.5 lg:pb-2">
                    {day > 0 && (
                      <span
                        className={`mx-auto flex aspect-square w-[82%] max-w-14 items-center justify-center rounded-[28%] text-[15px] lg:text-[20px] ${tone}`}
                        style={
                          service && day !== today
                            ? {
                                backgroundColor: `color-mix(in srgb, ${service.color} 18%, var(--color-block-ground))`,
                              }
                            : undefined
                        }
                      >
                        {day}
                        {day === today && <span className="sr-only"> {copy.today}</span>}
                        {service && <span className="sr-only"> {service.name}</span>}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
