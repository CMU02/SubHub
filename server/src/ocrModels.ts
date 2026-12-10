// OCR 프롬프트·JSON 스키마와 모델별 Workers AI 요청, 응답에서 내용·사용량 꺼내기
import type { PresetCatalog, PresetCurrency, PresetNames, PresetPlan } from "@subhub/shared";

/** 모델이 돌려줄 평평한 JSON 스키마. 모든 값은 null을 허용하고 모두 필수 */
export const OCR_SCHEMA = {
  type: "object",
  properties: {
    serviceName: { type: ["string", "null"] },
    price: { type: ["number", "null"] },
    currency: { type: ["string", "null"], enum: ["KRW", "USD", "EUR", "JPY", null] },
    billingCycle: { type: ["string", "null"], enum: ["monthly", "yearly", "weekly", null] },
    paymentDate: { type: ["string", "null"] },
    category: {
      type: ["string", "null"],
      enum: ["streaming", "music", "cloud", "productivity", "shopping", "other", null],
    },
    presetServiceId: { type: ["string", "null"] },
    presetPlanId: { type: ["string", "null"] },
  },
  required: [
    "serviceName",
    "price",
    "currency",
    "billingCycle",
    "paymentDate",
    "category",
    "presetServiceId",
    "presetPlanId",
  ],
} as const;

// 지시문. 날짜·이미지처럼 요청마다 바뀌는 값을 넣지 않아야 앞부분 캐시가 걸림
const INSTRUCTIONS = `You read a photo or screenshot of ONE subscription payment: an app store subscription screen, a receipt or invoice email, a card approval SMS, or a bank transaction detail.
Extract the subscription and answer with JSON only. Use null for any value that is not shown.
- serviceName: the subscribed service's brand name as printed (not the card company, bank, or app store). If several items are shown, pick the active subscription; ignore expired items and non-subscription purchases like cafes.
- price: number charged per billing cycle in the original currency (not cumulative totals, not converted won amounts, not order numbers).
- currency: one of KRW, USD, EUR, JPY ("원" or "₩" is KRW, "¥" or "円" is JPY).
- billingCycle: monthly, yearly, weekly, or null if not shown.
- paymentDate: YYYY-MM-DD. Prefer the next payment / renewal date when shown, otherwise the charge date. If the year is missing, use the year that makes it closest to today's date, which is given after the service list below.
- category: one of streaming, music, cloud, productivity, shopping, other.
- presetServiceId: if the service is in the list below, its id; otherwise null.
- presetPlanId: if presetServiceId is set and the plan can be told from the photo, the id of that service's plan; otherwise null.
Respond with a single JSON object and nothing else.

Popular services (id | names | aliases | plans: id (names, monthly prices)):`;

// 가격을 적는 통화 순서
const CURRENCIES: PresetCurrency[] = ["KRW", "USD", "JPY"];

// "ko / en / ja", 없는 언어는 뺌
function namesText(names: PresetNames): string {
  return [names.ko, names.en, names.ja].filter((n) => n !== undefined && n !== "").join(" / ");
}

// "plan-id (이름, KRW 0, USD 0)", 가격이 없는 통화는 뺌
function planText(plan: PresetPlan): string {
  const prices = CURRENCIES.flatMap((c) => {
    const price = plan.prices[c];
    return price === undefined ? [] : [`${c} ${price}`];
  });
  return `${plan.id} (${[namesText(plan.names), ...prices].join(", ")})`;
}

/** 지시문 + 인기 서비스 목록. 카탈로그 순서 그대로 쓰므로 같은 카탈로그면 항상 같은 문자열 */
export function buildOcrPrefix(catalog: PresetCatalog): string {
  const lines = catalog.services.map((s) => {
    const aliases = s.aliases.length > 0 ? s.aliases.join(", ") : "-";
    return `${s.id} | ${namesText(s.names)} | ${aliases} | ${s.plans.map(planText).join("; ")}`;
  });
  return [INSTRUCTIONS, ...lines].join("\n");
}

// 모델 id → 추가 매개변수. 두 모델 모두 '생각하기'를 끔 (켜도 정확도가 같고 응답이 1~2분까지 늘어남)
const MODEL_OPTIONS: Record<string, Record<string, unknown>> = {
  "@cf/deepseek-ai/deepseek-v4.1-flash-1017": { reasoning_effort: "none" },
  "@cf/qwen/qwen3.8-27b": { chat_template_kwargs: { enable_thinking: false } },
};

// 출력 JSON은 짧으므로 넉넉한 상한 (시험 도구와 같은 값)
const MAX_TOKENS = 1500;

/** 모델 하나에 보낼 Workers AI 입력. 고정 앞부분 → 오늘 날짜 → 이미지 순서 */
export function buildOcrInput(
  model: string,
  args: { prefix: string; today: string; imageDataUrl: string },
): Record<string, unknown> {
  return {
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: args.prefix },
          { type: "text", text: `Today (UTC) is ${args.today}.` },
          { type: "image_url", image_url: { url: args.imageDataUrl } },
        ],
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "subscription", schema: OCR_SCHEMA },
    },
    temperature: 0,
    max_tokens: MAX_TOKENS,
    ...MODEL_OPTIONS[model],
  };
}

/** 모델 호출 한 번의 사용량 */
export type AttemptUsage = {
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  neurons: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// 유한한 숫자만, 아니면 0
function numberOr0(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** 응답 내용: choices[0].message.content, 없으면 response, 둘 다 없으면 undefined */
export function extractContent(response: unknown): unknown {
  if (!isRecord(response)) return undefined;
  const choices = response.choices;
  if (Array.isArray(choices)) {
    const first: unknown = choices[0];
    if (isRecord(first) && isRecord(first.message)) {
      const content = first.message.content;
      if (content !== undefined && content !== null) return content;
    }
  }
  return response.response ?? undefined;
}

/** 응답의 usage에서 토큰·뉴런 수를 꺼냄. 없는 값은 0 */
export function extractUsage(response: unknown): AttemptUsage {
  const usage = isRecord(response) && isRecord(response.usage) ? response.usage : {};
  const details = isRecord(usage.prompt_tokens_details) ? usage.prompt_tokens_details : {};
  return {
    inputTokens: numberOr0(usage.prompt_tokens),
    cachedTokens: numberOr0(details.cached_tokens),
    outputTokens: numberOr0(usage.completion_tokens),
    neurons: numberOr0(usage.neurons),
  };
}
