// 서버·앱 계약: 서버 검증기(server/src/ocrResult.ts)가 만든 200 응답을 앱이 그대로 받아들이는지 확인함.
// 두 검증기의 값 범위(금액 하한·상한 등)가 어긋나면 서버는 성공으로 보내는데 앱이 값을 버리게 됨
import { describe, expect, test } from "bun:test";
import type { PresetCatalog } from "@subhub/shared";
import { isMeaningful, toOcrResult } from "../../../server/src/ocrResult";
import { ocrToCaptured, parseOcrResult } from "../../domain/ocr";
import { newSubscriptionForm } from "../../domain/subscriptionForm";
import { classifyOcrResponse } from "../ocrApi";

const catalog: PresetCatalog = {
  version: "1",
  services: [
    {
      id: "netflix",
      names: { ko: "넷플릭스", en: "Netflix" },
      aliases: [],
      category: "streaming",
      color: "#FF3B30",
      icon: "play",
      plans: [
        {
          id: "netflix-premium",
          names: { ko: "프리미엄" },
          prices: { KRW: 17000 },
          isDefault: true,
        },
      ],
    },
  ],
};

// 모델이 돌려줄 수 있는 출력들 (경계 값 포함)
const modelOutputs: Record<string, unknown>[] = [
  { serviceName: "Netflix", price: 17000, currency: "KRW", billingCycle: "monthly" },
  { price: 0.005, currency: "USD" },
  { price: 0.01, currency: "USD" },
  { price: "0.01" },
  { price: 0.5, currency: "KRW" },
  { price: 0.99, currency: "JPY" },
  { price: 0.01 },
  { price: 0.5, currency: "USD" },
  { price: 9_999_999, currency: "KRW" },
  { price: 10_000_000 },
  { price: 26.99, currency: "EUR", paymentDate: "2026-12-15", billingCycle: "weekly" },
  { presetServiceId: "netflix", presetPlanId: "netflix-premium" },
  { presetServiceId: "netflix", presetPlanId: "unknown-plan", category: "music" },
  { serviceName: "  Spotify  ", paymentDate: "2026-02-30" },
];

describe("서버 OCR 결과 → 앱 계약", () => {
  test("서버가 보내는 값을 앱 검증기가 하나도 버리지 않음", () => {
    for (const raw of modelOutputs) {
      const server = toOcrResult(raw, catalog);
      const wire: unknown = JSON.parse(JSON.stringify(server));
      expect({ raw, app: parseOcrResult(wire) }).toEqual({ raw, app: server });
    }
  });

  test("앱이 성공으로 받은 200은 폼에 이름이나 금액을 채움", () => {
    const today = new Date(2026, 11, 8);
    for (const raw of modelOutputs) {
      const server = toOcrResult(raw, catalog);
      if (!isMeaningful(server)) continue; // 서버가 422로 보내는 경우
      const outcome = classifyOcrResponse(200, JSON.parse(JSON.stringify(server)));
      // 서버가 성공(200)으로 보내는 결과는 앱도 성공으로 받아야 함 (아니면 대체 모델을 놓침)
      expect({ raw, kind: outcome.kind }).toEqual({ raw, kind: "ok" });
      if (outcome.kind !== "ok") continue;
      const captured = ocrToCaptured(outcome.result, { locale: "ko", display: "KRW" });
      const { aiFilled } = newSubscriptionForm(today, captured);
      const filled = aiFilled.includes("serviceName") || aiFilled.includes("price");
      expect({ raw, filled }).toEqual({ raw, filled: true });
    }
  });
});
