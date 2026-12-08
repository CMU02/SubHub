import { expect, test } from "bun:test";
import type { PresetCatalog } from "@subhub/shared";
import {
  buildOcrInput,
  buildOcrPrefix,
  extractContent,
  extractUsage,
  OCR_SCHEMA,
} from "./ocrModels";

const DEEPSEEK = "@cf/deepseek-ai/deepseek-v4.1-flash-1017";
const QWEN = "@cf/qwen/qwen3.8-27b";

// 티빙(영어·일본어 이름·가격 일부 없음)과 넷플릭스(요금제 하나, 세 통화 가격) 두 서비스.
// id·이름 알파벳 순서와 반대로 두어, 정렬하지 않고 카탈로그 순서를 지키는지 확인한다
const catalog: PresetCatalog = {
  version: "3",
  services: [
    {
      id: "tving",
      names: { ko: "티빙" },
      aliases: [],
      category: "streaming",
      color: "#FF2D55",
      icon: "tv",
      plans: [
        { id: "tving-basic", names: { ko: "베이직" }, prices: { KRW: 9500 }, isDefault: true },
      ],
    },
    {
      id: "netflix",
      names: { ko: "넷플릭스", en: "Netflix", ja: "Netflix" },
      aliases: ["넷플"],
      category: "streaming",
      color: "#FF3B30",
      icon: "play",
      plans: [
        {
          id: "netflix-premium",
          names: { ko: "프리미엄", en: "Premium" },
          prices: { KRW: 17000, USD: 26.99, JPY: 2590 },
          isDefault: true,
        },
      ],
    },
  ],
};

type Part = { type: string; text?: string; image_url?: { url: string } };

// 요청의 첫 user 메시지 내용 조각들
function partsOf(input: Record<string, unknown>): Part[] {
  const messages = input.messages as { role: string; content: Part[] }[];
  expect(messages).toHaveLength(1);
  expect(messages[0]?.role).toBe("user");
  return messages[0]?.content ?? [];
}

test("input keeps the fixed prefix first and the image last", () => {
  const prefix = buildOcrPrefix(catalog);
  const a = buildOcrInput(DEEPSEEK, {
    prefix,
    today: "2026-12-08",
    imageDataUrl: "data:image/jpeg;base64,AAA",
  });
  const b = buildOcrInput(DEEPSEEK, {
    prefix,
    today: "2026-12-09",
    imageDataUrl: "data:image/png;base64,BBB",
  });
  const contentA = partsOf(a);
  const contentB = partsOf(b);
  expect(contentA[0]).toEqual({ type: "text", text: prefix });
  expect(contentA[0]).toEqual(contentB[0]);
  expect(contentA[1]?.text).toContain("2026-12-08");
  expect(contentA.at(-1)).toEqual({
    type: "image_url",
    image_url: { url: "data:image/jpeg;base64,AAA" },
  });
  expect(a.response_format).toEqual({
    type: "json_schema",
    json_schema: { name: "subscription", schema: OCR_SCHEMA },
  });
  expect(a.temperature).toBe(0);
});

test("prefix lists catalog ids deterministically", () => {
  const p = buildOcrPrefix(catalog);
  expect(p).toBe(buildOcrPrefix(structuredClone(catalog)));
  expect(p).toContain("netflix");
  expect(p).toContain("netflix-premium");
  expect(p).not.toMatch(/\d{4}-\d{2}-\d{2}/); // 날짜가 들어가면 캐시가 깨짐
});

test("prefix writes one line per service in catalog order", () => {
  const lines = buildOcrPrefix(catalog).split("\n");
  const netflix = lines.find((l) => l.startsWith("netflix |"));
  const tving = lines.find((l) => l.startsWith("tving |"));
  expect(netflix).toBe(
    "netflix | 넷플릭스 / Netflix / Netflix | 넷플 | netflix-premium (프리미엄 / Premium, KRW 17000, USD 26.99, JPY 2590)",
  );
  // 없는 이름·별칭·통화는 건너뜀
  expect(tving).toBe("tving | 티빙 | - | tving-basic (베이직, KRW 9500)");
  expect(lines.indexOf(tving ?? "")).toBeLessThan(lines.indexOf(netflix ?? ""));
});

test("schema is flat, nullable and requires every field", () => {
  const keys = [
    "serviceName",
    "price",
    "currency",
    "billingCycle",
    "paymentDate",
    "category",
    "presetServiceId",
    "presetPlanId",
  ];
  expect(Object.keys(OCR_SCHEMA.properties).sort()).toEqual([...keys].sort());
  expect([...OCR_SCHEMA.required].sort()).toEqual([...keys].sort());
  for (const prop of Object.values(OCR_SCHEMA.properties)) {
    expect(prop.type).toContain("null");
    if ("enum" in prop) expect(prop.enum).toContain(null);
  }
  expect(OCR_SCHEMA.properties.currency.enum).toEqual(["KRW", "USD", "EUR", "JPY", null]);
});

test("model-specific options turn thinking off", () => {
  const args = { prefix: "p", today: "2026-12-08", imageDataUrl: "data:image/jpeg;base64,A" };
  const deepseek = buildOcrInput(DEEPSEEK, args);
  const qwen = buildOcrInput(QWEN, args);
  const other = buildOcrInput("@cf/other/model", args);
  expect(deepseek.reasoning_effort).toBe("none");
  expect(qwen.chat_template_kwargs).toEqual({ enable_thinking: false });
  // 모델마다 자기 매개변수만 들어가고, 표에 없는 모델에는 아무것도 붙지 않음
  expect(deepseek).not.toHaveProperty("chat_template_kwargs");
  expect(qwen).not.toHaveProperty("reasoning_effort");
  expect(other).not.toHaveProperty("reasoning_effort");
  expect(other).not.toHaveProperty("chat_template_kwargs");
  expect(Object.keys(other).sort()).toEqual(
    ["max_tokens", "messages", "response_format", "temperature"].sort(),
  );
});

test("extractContent and extractUsage read Workers AI responses", () => {
  const res = {
    choices: [{ message: { content: '{"price":1}' } }],
    usage: {
      prompt_tokens: 900,
      completion_tokens: 50,
      prompt_tokens_details: { cached_tokens: 600 },
      neurons: 30.5,
    },
  };
  expect(extractContent(res)).toBe('{"price":1}');
  expect(extractUsage(res)).toEqual({
    inputTokens: 900,
    cachedTokens: 600,
    outputTokens: 50,
    neurons: 30.5,
  });
  expect(extractUsage({})).toEqual({
    inputTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    neurons: 0,
  });
  expect(extractContent({ response: "x" })).toBe("x");
});

test("extract functions tolerate odd responses", () => {
  expect(extractContent(null)).toBeUndefined();
  expect(extractContent("text")).toBeUndefined();
  expect(extractContent({ choices: [] })).toBeUndefined();
  expect(extractContent({ choices: [{ message: { content: { price: 1 } } }] })).toEqual({
    price: 1,
  });
  expect(extractUsage(null)).toEqual({
    inputTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    neurons: 0,
  });
  expect(
    extractUsage({ usage: { prompt_tokens: "900", completion_tokens: Number.NaN, neurons: 2 } }),
  ).toEqual({ inputTokens: 0, cachedTokens: 0, outputTokens: 0, neurons: 2 });
});
