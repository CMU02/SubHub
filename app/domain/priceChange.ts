// 요금 변경 표시 (DESIGN.md "Changed Ink": 상세 화면에서 확인하기 전까지 "요금 변경"). 화면과 무관한 순수 함수
import type { Subscription } from "../types/Subscription";

type PriceFields = Pick<Subscription, "price" | "currency">;

export type PriceChangeFields = Required<
  Pick<Subscription, "previousPrice" | "previousCurrency" | "priceChangedAt" | "priceChangeSeen">
>;

const sameCurrency = (a: string | undefined, b: string | undefined) =>
  (a || "KRW").toUpperCase() === (b || "KRW").toUpperCase();

/** 요금(금액이나 통화)이 바뀌었는지. 금액은 숫자로 비교 ("13500"과 13500.0은 같음) */
export const isPriceChanged = (before: PriceFields, after: PriceFields): boolean =>
  Number(before.price) !== Number(after.price) || !sameCurrency(before.currency, after.currency);

/**
 * 저장할 때 붙일 요금 변경 기록. 요금이 그대로면 null (기존 기록을 건드리지 않음)
 * 바뀌었으면 바뀌기 전 요금을 남기고 "아직 확인하지 않음"으로 둠
 */
export const priceChangeOnSave = (
  before: PriceFields,
  after: PriceFields,
  now: Date = new Date(),
): PriceChangeFields | null =>
  isPriceChanged(before, after)
    ? {
        previousPrice: before.price,
        previousCurrency: (before.currency || "KRW").toUpperCase(),
        priceChangedAt: now.toISOString(),
        priceChangeSeen: false,
      }
    : null;

/** 요금이 바뀐 뒤 아직 상세 화면에서 확인하지 않았는지. 기록이 없는 예전 데이터는 false */
export const hasUnseenPriceChange = (sub: Subscription): boolean =>
  sub.priceChangeSeen === false && sub.previousPrice != null;

/** 홈에서 "요금 변경"을 붙일 구독 id */
export const unseenPriceChangeIds = (subs: readonly Subscription[]): Set<string> =>
  new Set(subs.filter(hasUnseenPriceChange).map((s) => s.id));
