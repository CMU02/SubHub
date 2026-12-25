// 비싼 순서로 세운 막대. 높이와 비율은 예시 구독에서 계산함
import type { CSSProperties } from "react";
import Lines from "@/components/Lines";
import Entrance from "@/components/landing/Entrance";
import type { LandingCopy } from "@/content/landing";
import type { Locale } from "@/content/locales";
import { fill, spending, totals } from "@/lib/view";
import motion from "./motion.module.css";
import ServiceTile from "./ServiceTile";

const TOP = 3;

export default function Spending({
  copy,
  locale,
}: {
  copy: LandingCopy["analytics"];
  locale: Locale;
}) {
  const { bars, topPercent } = spending(locale);
  const total = totals(locale);
  return (
    <section aria-labelledby="spending-title" className="wrap py-18 lg:py-28">
      <h2 id="spending-title" className="title-section">
        <Lines text={copy.title} locale={locale} />
      </h2>
      <Entrance className="mt-5 grid gap-7 rounded-[28px] bg-surface px-5 py-6 lg:mt-14 lg:grid-cols-[300fr_820fr] lg:gap-16 lg:rounded-[40px] lg:p-12">
        <div className="self-end lg:pb-7">
          <h3 className="text-[22px] leading-[28px] font-bold lg:text-[24px] lg:leading-[32px] xl:text-[32px] xl:leading-[41px] xl:[&:lang(en)]:text-[28px]">
            <Lines text={fill(copy.summary, { percent: topPercent })} locale={locale} />
          </h3>
          <p className="mt-1 text-[14px] leading-[20px] text-ink-2 lg:mt-2 lg:text-[16px] lg:leading-[22px]">
            {fill(copy.totals, { month: total.month, year: total.year })}
          </p>
        </div>
        <ol className="grid grid-cols-6 gap-2 [--bar:178px] lg:gap-4 lg:[--bar:320px]">
          {bars.map((bar, i) => (
            <li
              key={bar.id}
              className="flex flex-col items-center justify-end"
              style={{ "--step": i } as CSSProperties}
            >
              <span className="sr-only">{bar.name}</span>
              <span
                className={`${motion.percent} text-[12px] leading-[16px] font-semibold sm:text-[16px] sm:leading-[22px] ${i < TOP ? "text-ink" : "text-ink-2"}`}
              >
                {bar.percent}
              </span>
              <span
                aria-hidden
                className={`${motion.bar} mt-2 w-full rounded-tile lg:mt-3 lg:rounded-panel ${i < TOP ? "bg-brand" : "bg-surface-2"}`}
                style={{ height: `calc(var(--bar) * ${bar.ratio.toFixed(4)})` }}
              />
              <ServiceTile color={bar.color} icon={bar.icon} className="mt-2 size-9 lg:mt-3" />
              <span className="mt-3 text-[15px] leading-[20px] text-ink-2 max-sm:sr-only">
                {bar.amount}
              </span>
            </li>
          ))}
        </ol>
      </Entrance>
    </section>
  );
}
