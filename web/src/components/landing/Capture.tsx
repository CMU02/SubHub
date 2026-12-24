// 영수증 사진이 구독 정보로 채워지는 모습
import type { CSSProperties } from "react";
import Lines from "@/components/Lines";
import Entrance from "@/components/landing/Entrance";
import type { LandingCopy } from "@/content/landing";
import type { Locale } from "@/content/locales";
import { RECEIPT_SERVICE_ID, SERVICES } from "@/content/services";
import { formatMoney, receiptDate } from "@/lib/view";
import motion from "./motion.module.css";
import ServiceTile from "./ServiceTile";

const step = (n: number) => ({ "--step": n }) as CSSProperties;

export default function Capture({
  copy,
  locale,
}: {
  copy: LandingCopy["capture"];
  locale: Locale;
}) {
  const service = SERVICES[locale].find((s) => s.id === RECEIPT_SERVICE_ID) ?? SERVICES[locale][0];
  const amount = formatMoney(locale, service.price);
  const lines = [
    { term: copy.paidOn, detail: receiptDate(locale, service.date) },
    { term: copy.plan, detail: amount },
    { term: copy.paidWith, detail: copy.card },
  ];
  const fields = [
    { term: copy.price, detail: amount },
    { term: copy.paymentDay, detail: copy.paymentDayValue },
    { term: copy.currency, detail: copy.currencyValue },
  ];

  return (
    <section
      id="capture"
      aria-labelledby="capture-title"
      className="bg-surface py-18 lg:pt-28 lg:pb-13"
    >
      <div className="wrap">
        <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[800fr_480fr] lg:gap-x-0">
          <h2 id="capture-title" className="title-section">
            <Lines text={copy.title} locale={locale} />
          </h2>
          <p className="text-reading text-ink-2">
            <Lines text={copy.body} locale={locale} only="wide" />
          </p>
        </div>
        <Entrance className="mt-5 grid items-center justify-items-center gap-3 overflow-hidden rounded-[28px] bg-brand-container px-5 py-6 md:grid-cols-2 md:gap-8 md:px-10 md:py-[50px] lg:mt-12 lg:rounded-[40px] xl:grid-cols-[1fr_480px] xl:pr-32 xl:pl-17">
          <div
            className={`${motion.receipt} w-[256px] rotate-[-4deg] rounded-chip bg-white px-6 py-7 text-[14px] text-ink-2 shadow-[0_12px_28px_#062b2526] lg:w-[320px] lg:px-7 lg:py-9 lg:text-[16px]`}
          >
            <p className="text-[19px] font-semibold text-ink lg:text-[22px]">{service.name}</p>
            <p className="mt-1 text-[13px] lg:mt-2">{copy.receipt}</p>
            <dl className="mt-3 space-y-2 border-y border-dashed border-outline py-3 lg:mt-4 lg:space-y-3 lg:py-4">
              {lines.map((line) => (
                <div key={line.term} className="flex justify-between gap-3">
                  <dt>{line.term}</dt>
                  <dd>{line.detail}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex justify-between text-[16px] font-semibold text-ink lg:mt-4 lg:text-[18px]">
              {copy.total}
              <span>{amount}</span>
            </p>
          </div>
          <div
            className={`${motion.form} w-full max-w-[480px] rounded-[24px] bg-surface p-5 lg:rounded-dialog lg:p-7`}
          >
            <div className={`${motion.field} flex items-center gap-4 pb-5`} style={step(0)}>
              <ServiceTile
                color={service.color}
                icon={service.icon}
                className="size-14 rounded-panel"
              />
              <p className="text-[15px] leading-[20px] text-ink-2">
                <strong className="block pb-0.5 text-[22px] leading-[28px] font-semibold text-ink">
                  {service.name}
                </strong>
                {copy.readFromPhoto}
              </p>
            </div>
            <dl>
              {fields.map((field, i) => (
                <div
                  key={field.term}
                  className={`${motion.field} flex justify-between gap-3 border-t border-separator py-4 text-[15px] lg:text-[16px] leading-[22px]`}
                  style={step(i + 1)}
                >
                  <dt className="whitespace-nowrap text-ink-2">{field.term}</dt>
                  <dd className="text-right font-semibold">{field.detail}</dd>
                </div>
              ))}
            </dl>
            {/* 앱 화면의 저장 버튼 그림. 웹에서는 누를 일이 없어 버튼으로 만들지 않음 */}
            <p
              className={`${motion.field} mt-3 flex h-13 items-center justify-center rounded-panel bg-brand text-[17px] font-semibold text-on-brand`}
              style={step(4)}
            >
              {copy.save}
            </p>
          </div>
        </Entrance>
        <p className="text-reading mt-5 text-ink-2 lg:mt-6">{copy.note}</p>
      </div>
    </section>
  );
}
