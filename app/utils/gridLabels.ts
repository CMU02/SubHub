// 아이콘 판의 스크린 리더 문장: "11월 25일 수요일, 쿠팡 와우, 7,890원, 2일 후"
import type { HomeRow } from "../domain/home";
import { billingWhenLabel } from "./billingLabel";
import { countKey } from "./countKey";
import { dateParams } from "./dayLabel";
import { spokenMoney } from "./subscriptionLabels";

type T = (key: string, params?: Record<string, string>) => string;

export const subscriptionA11y = (row: HomeRow, t: T): string => {
  const sub = row.subscription;
  const amount = spokenMoney(sub.price, sub.currency || "KRW", t);
  const main =
    row.nextDate == null || row.daysUntil == null
      ? t("home.list.a11yRow", {
          name: sub.serviceName,
          detail: billingWhenLabel(sub, t),
          amount,
        })
      : t("home.blocks.a11yBlock", {
          date: t("home.blocks.dateFull", dateParams(row.nextDate, t)),
          names: sub.serviceName,
          amount,
          when:
            row.daysUntil === 0
              ? t("home.blocks.a11yToday")
              : t(countKey("home.blocks.a11yInDays", row.daysUntil), {
                  days: String(row.daysUntil),
                }),
        });
  return row.changed ? `${t("home.blocks.changed")}, ${main}` : main;
};
