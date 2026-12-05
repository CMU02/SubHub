import { describe, expect, test } from "bun:test";
import type { PresetPlan, PresetService } from "@subhub/shared";
import {
  defaultPlan,
  filterPresets,
  fromPrice,
  groupByCategory,
  parseCachedCatalog,
  parseFetchedCatalog,
  parsePresetCatalog,
  pickPlanPrice,
  presetColor,
  presetEditDayError,
  presetEditParams,
  presetIcon,
  presetListStatus,
  presetName,
  presetPlanRows,
  presetToForm,
  readCachedCatalog,
  shouldReplaceCatalog,
} from "../presets";
import { newSubscriptionForm, validateForm } from "../subscriptionForm";

const plan = (extra: Partial<PresetPlan> = {}): PresetPlan => ({
  id: "p",
  names: { ko: "요금제" },
  prices: { KRW: 1000 },
  isDefault: false,
  ...extra,
});

const service = (extra: Partial<PresetService> = {}): PresetService => ({
  id: "s",
  names: { ko: "서비스" },
  aliases: [],
  category: "other",
  color: "#007AFF",
  icon: "play",
  plans: [plan()],
  ...extra,
});

const netflix = service({
  id: "netflix",
  names: { ko: "넷플릭스", en: "Netflix" },
  aliases: ["넷플"],
  category: "streaming",
  color: "#ff3b30",
  icon: "tv",
  plans: [
    plan({ id: "ads", names: { ko: "광고형 스탠다드" }, prices: { KRW: 5500 } }),
    plan({
      id: "std",
      names: { ko: "스탠다드", en: "Standard" },
      prices: { KRW: 13500, USD: 15.49 },
      isDefault: true,
    }),
  ],
});

const claude = service({
  id: "claude",
  names: { ko: "Claude" },
  category: "productivity",
  color: "#FF9500",
  icon: "sparkles",
  plans: [
    plan({ id: "pro", prices: { USD: 20, KRW: 29000 } }),
    plan({ id: "max", prices: { USD: 100 } }),
  ],
});

const today = new Date(2026, 11, 4); // 2026-12-04 (금요일)
const opts = {
  locale: "ko" as const,
  display: "KRW" as const,
  today,
  isKnownIcon: () => true,
};

describe("presetName", () => {
  test("ja는 ja → en → ko, en은 en → ko, ko는 ko", () => {
    expect(presetName({ ko: "넷플릭스", en: "Netflix" }, "ja")).toBe("Netflix");
    expect(presetName({ ko: "넷플릭스" }, "en")).toBe("넷플릭스");
    expect(presetName({ ko: "넷플릭스", en: "Netflix", ja: "ネットフリックス" }, "ko")).toBe(
      "넷플릭스",
    );
    expect(presetName({ ko: "넷플릭스", en: "Netflix", ja: "ネットフリックス" }, "ja")).toBe(
      "ネットフリックス",
    );
  });

  test("빈 이름은 다음 언어로 넘어감", () => {
    expect(presetName({ ko: "넷플릭스", en: "", ja: "" }, "ja")).toBe("넷플릭스");
  });

  test("공백뿐인 이름도 다음 언어로 넘어감", () => {
    expect(presetName({ ko: "넷플릭스", en: "   " }, "en")).toBe("넷플릭스");
    expect(presetName({ ko: "넷플릭스", en: " ", ja: "\t" }, "ja")).toBe("넷플릭스");
    expect(presetName({ ko: "넷플릭스", en: "Netflix", ja: "  " }, "ja")).toBe("Netflix");
  });
});

describe("pickPlanPrice (Review Focus 1)", () => {
  test("표시 통화 가격이 있으면 그 통화", () => {
    expect(pickPlanPrice(netflix.plans[1], "USD")).toEqual({ amount: 15.49, currency: "USD" });
  });

  test("표시 통화 가격이 없으면 KRW → USD → JPY 순서로 처음 있는 통화", () => {
    expect(pickPlanPrice(netflix.plans[0], "JPY")).toEqual({ amount: 5500, currency: "KRW" });
    expect(pickPlanPrice(claude.plans[1], "KRW")).toEqual({ amount: 100, currency: "USD" });
    expect(pickPlanPrice(plan({ prices: { JPY: 1490 } }), "USD")).toEqual({
      amount: 1490,
      currency: "JPY",
    });
  });

  test("가격이 하나도 없으면 null", () => {
    expect(pickPlanPrice(plan({ prices: {} }), "KRW")).toBeNull();
  });
});

describe("fromPrice", () => {
  test("어느 요금제라도 값이 있는 첫 통화로 고르고, 그 통화의 최솟값", () => {
    expect(fromPrice(netflix, "KRW")).toEqual({ amount: 5500, currency: "KRW" });
    expect(fromPrice(netflix, "USD")).toEqual({ amount: 15.49, currency: "USD" });
    expect(fromPrice(claude, "KRW")).toEqual({ amount: 29000, currency: "KRW" });
    expect(fromPrice(claude, "JPY")).toEqual({ amount: 29000, currency: "KRW" });
  });

  test("가격이 하나도 없으면 null", () => {
    expect(fromPrice(service({ plans: [plan({ prices: {} })] }), "KRW")).toBeNull();
  });
});

describe("filterPresets", () => {
  test("공백·대소문자를 무시하고 세 언어 이름과 별칭에서 부분 일치", () => {
    expect(filterPresets([netflix, claude], "NET FLIX").map((s) => s.id)).toEqual(["netflix"]);
    expect(filterPresets([netflix, claude], "넷플").map((s) => s.id)).toEqual(["netflix"]);
    expect(filterPresets([netflix, claude], "laud").map((s) => s.id)).toEqual(["claude"]);
    expect(
      filterPresets([service({ id: "jp", names: { ko: "가", ja: "ネット" } })], "ネット").map(
        (s) => s.id,
      ),
    ).toEqual(["jp"]);
    expect(filterPresets([netflix, claude], "없는서비스")).toEqual([]);
  });

  test("검색어가 비면 전체", () => {
    expect(filterPresets([netflix, claude], " ").length).toBe(2);
    expect(filterPresets([netflix, claude], "").length).toBe(2);
  });
});

describe("groupByCategory", () => {
  test("CATEGORY_VALUES 순서, 빈 묶음 제외, 모르는 분류는 other", () => {
    const groups = groupByCategory([claude, netflix, service({ id: "x", category: "unknown" })]);
    expect(groups.map((g) => g.category)).toEqual(["streaming", "productivity", "other"]);
    expect(groups[2].services.map((s) => s.id)).toEqual(["x"]);
  });

  test("같은 분류 안에서는 받은 순서 유지", () => {
    const a = service({ id: "a", category: "music" });
    const b = service({ id: "b", category: "music" });
    expect(groupByCategory([b, a])[0].services.map((s) => s.id)).toEqual(["b", "a"]);
  });
});

describe("presetListStatus (받은 목록이 비었을 때)", () => {
  test("ready인데 서비스가 0개면 error (검색 결과 없음 문구 대신 다시 시도)", () => {
    expect(presetListStatus("ready", 0)).toBe("error");
  });

  test("저장본이 빈 목록이고 새로 받는 중이면 loading", () => {
    expect(presetListStatus("refreshing", 0)).toBe("loading");
  });

  test("서비스가 있으면 그대로", () => {
    expect(presetListStatus("ready", 3)).toBe("ready");
    expect(presetListStatus("refreshing", 3)).toBe("refreshing");
  });

  test("loading·error는 그대로", () => {
    expect(presetListStatus("loading", 0)).toBe("loading");
    expect(presetListStatus("error", 0)).toBe("error");
  });
});

describe("defaultPlan", () => {
  test("isDefault인 요금제, 없으면 첫 요금제", () => {
    expect(defaultPlan(netflix, "KRW").id).toBe("std");
    expect(defaultPlan(claude, "KRW").id).toBe("pro");
  });

  // 디즈니+: 미국엔 광고 없는 스탠다드 단독이 없어 기본 요금제에 USD가 없음
  const disney = service({
    id: "disney-plus",
    plans: [
      plan({ id: "ads", prices: { KRW: 7000, USD: 12.49 } }),
      plan({ id: "std", prices: { KRW: 11500, JPY: 1250 }, isDefault: true }),
      plan({ id: "premium", prices: { KRW: 16500, USD: 21.49, JPY: 1670 } }),
    ],
  });

  test("기본 요금제에 표시 통화 가격이 없으면 표시 통화 가격이 있는 첫 요금제", () => {
    expect(defaultPlan(disney, "USD").id).toBe("ads");
    expect(defaultPlan(disney, "KRW").id).toBe("std");
    expect(defaultPlan(disney, "JPY").id).toBe("std");
  });

  test("표시 통화 가격이 있는 요금제가 없으면 isDefault, 없으면 첫 요금제", () => {
    expect(defaultPlan(netflix, "JPY").id).toBe("std");
    expect(defaultPlan(claude, "JPY").id).toBe("pro");
  });
});

describe("presetToForm", () => {
  test("매월, 결제일·요일은 오늘, 결제 수단은 비움, 색은 대문자", () => {
    const f = presetToForm(netflix, netflix.plans[1], {
      locale: "ko",
      display: "KRW",
      today,
      isKnownIcon: (id) => id === "tv",
    });
    expect(f).toEqual({
      serviceName: "넷플릭스",
      category: "streaming",
      price: "13500",
      currency: "KRW",
      billingCycle: "monthly",
      paymentDate: "4",
      paymentWeekday: 5,
      paymentMethod: "",
      color: "#FF3B30",
      icon: "tv",
    });
  });

  test("달러는 소수 둘째 자리까지, 모르는 아이콘은 FALLBACK_ICON", () => {
    expect(
      presetToForm(claude, claude.plans[0], {
        locale: "en",
        display: "USD",
        today,
        isKnownIcon: () => false,
      }),
    ).toMatchObject({ price: "20.00", currency: "USD", icon: "play" });
  });

  test("구독 색 10가지에 없는 색은 FALLBACK_COLOR", () => {
    expect(presetToForm(service({ color: "#123456" }), plan(), opts).color).toBe("#007AFF");
  });

  test("Review Focus 1: 표시 통화 가격이 없으면 다른 통화 가격과 그 통화로 채움", () => {
    expect(presetToForm(netflix, netflix.plans[0], { ...opts, display: "JPY" })).toMatchObject({
      price: "5500",
      currency: "KRW",
    });
  });

  test("이름은 기기 언어 기준", () => {
    expect(presetToForm(netflix, netflix.plans[1], { ...opts, locale: "ja" }).serviceName).toBe(
      "Netflix",
    );
  });

  test("공백뿐인 언어 이름은 ko로 채워 검사를 통과함", () => {
    const f = presetToForm(service({ names: { ko: "넷플릭스", en: "   " } }), plan(), {
      ...opts,
      locale: "en",
    });
    expect(f.serviceName).toBe("넷플릭스");
    expect(validateForm(f).serviceName).toBeUndefined();
  });

  test("모르는 분류는 other", () => {
    expect(presetToForm(service({ category: "unknown" }), plan(), opts).category).toBe("other");
  });

  test("가격이 없는 요금제는 빈 요금으로 채워 검사에서 막힘", () => {
    const f = presetToForm(netflix, plan({ prices: {} }), opts);
    expect(f.price).toBe("");
    expect(validateForm(f).price).toBe("priceInvalid");
  });

  test("Review Focus 2: 결제일이 빈 칸·0·32면 검사에서 막힘", () => {
    const f = presetToForm(netflix, netflix.plans[1], opts);
    expect(validateForm(f)).toEqual({});
    expect(validateForm({ ...f, paymentDate: "0" }).paymentDate).toBe("paymentDateRange");
    expect(validateForm({ ...f, paymentDate: "" }).paymentDate).toBeDefined();
    expect(validateForm({ ...f, paymentDate: "32" }).paymentDate).toBe("paymentDateRange");
  });
});

describe("parsePresetCatalog (Review Focus 3)", () => {
  test("최상위 모양이 틀리면 null", () => {
    expect(parsePresetCatalog(null)).toBeNull();
    expect(parsePresetCatalog(undefined)).toBeNull();
    expect(parsePresetCatalog("catalog")).toBeNull();
    expect(parsePresetCatalog(42)).toBeNull();
    expect(parsePresetCatalog([])).toBeNull();
    expect(parsePresetCatalog({ version: 1, services: [] })).toBeNull();
    expect(parsePresetCatalog({ version: "v", services: {} })).toBeNull();
  });

  test("이전 버전 모양의 서비스는 뺌", () => {
    expect(
      parsePresetCatalog({ version: "v", services: [{ id: "old", name: "옛 모양", plans: [] }] }),
    ).toEqual({ version: "v", services: [] });
  });

  test("JSON으로 오간 정상 목록은 그대로", () => {
    const parsed = parsePresetCatalog(
      JSON.parse(JSON.stringify({ version: "v", services: [netflix] })),
    );
    expect(parsed?.services[0].plans.length).toBe(2);
    expect(parsed).toEqual({ version: "v", services: [netflix] });
  });

  test("가격이 문자열인 요금제는 버리고, 요금제가 없어진 서비스도 뺌", () => {
    expect(
      parsePresetCatalog({
        version: "v",
        services: [
          {
            ...netflix,
            plans: [{ id: "p", names: { ko: "x" }, prices: { KRW: "5500" }, isDefault: false }],
          },
        ],
      })?.services,
    ).toEqual([]);
  });

  test("모양이 틀린 요금제만 빼고 나머지는 남김", () => {
    const parsed = parsePresetCatalog({
      version: "v",
      services: [
        {
          ...netflix,
          plans: [
            null,
            { id: "noprice", names: { ko: "x" }, prices: {}, isDefault: false },
            { id: "neg", names: { ko: "x" }, prices: { KRW: -1 }, isDefault: false },
            { id: "noname", names: {}, prices: { KRW: 1 }, isDefault: false },
            {
              id: "ok",
              names: { ko: "x" },
              prices: { KRW: 1, USD: null, EUR: 2 },
              isDefault: true,
            },
          ],
        },
      ],
    });
    expect(parsed?.services[0].plans).toEqual([
      { id: "ok", names: { ko: "x" }, prices: { KRW: 1 }, isDefault: true },
    ]);
  });

  test("공백뿐인 en·ja 이름은 버림", () => {
    const parsed = parsePresetCatalog({
      version: "v",
      services: [{ ...netflix, names: { ko: "넷플릭스", en: "  ", ja: "\n" } }],
    });
    expect(parsed?.services[0].names).toEqual({ ko: "넷플릭스" });
  });

  test("폼 금액으로 옮길 수 없는 가격은 요금제를 버림", () => {
    const plansOf = (prices: Record<string, number>) =>
      parsePresetCatalog({
        version: "v",
        services: [
          { ...netflix, plans: [{ id: "p", names: { ko: "x" }, prices, isDefault: true }] },
        ],
      })?.services ?? [];
    // 너무 커서 지수 표기("1e+21")가 되는 값
    expect(plansOf({ KRW: 1e21 })).toEqual([]);
    expect(plansOf({ KRW: 1e9 })).toEqual([]);
    // 통화의 최소 단위보다 작아 0이 되는 값
    expect(plansOf({ USD: 0.001 })).toEqual([]);
    expect(plansOf({ USD: 1e-7 })).toEqual([]);
    expect(plansOf({ KRW: 0.4 })).toEqual([]);
    expect(plansOf({ JPY: 0.1 })).toEqual([]);
    // 한 통화라도 틀리면 요금제 전체를 버림
    expect(plansOf({ KRW: 5500, USD: 0.001 })).toEqual([]);
  });

  test("통화의 최소 단위 가격은 남기고 폼 검사를 통과함", () => {
    for (const [prices, display, price] of [
      [{ USD: 0.01 }, "USD", "0.01"],
      [{ KRW: 1 }, "KRW", "1"],
      [{ JPY: 1 }, "JPY", "1"],
      [{ KRW: 999_999_999 }, "KRW", "999999999"],
    ] as const) {
      const parsed = parsePresetCatalog({
        version: "v",
        services: [
          { ...netflix, plans: [{ id: "p", names: { ko: "x" }, prices, isDefault: true }] },
        ],
      });
      const s = parsed?.services[0];
      expect(s).toBeDefined();
      if (!s) continue;
      const f = presetToForm(s, s.plans[0], { ...opts, display });
      expect(f.price).toBe(price);
      expect(validateForm(f)).toEqual({});
    }
  });

  test("어떤 값이 와도 멈추지 않음", () => {
    expect(
      parsePresetCatalog({
        version: "v",
        services: [
          null,
          3,
          "x",
          [],
          { ...netflix, plans: null },
          { ...netflix, names: null },
          { ...netflix, aliases: "넷플" },
          { ...netflix, color: 1 },
        ],
      }),
    ).toEqual({ version: "v", services: [] });
  });
});

describe("presetColor·presetIcon (목록 행 타일과 저장 값이 같게)", () => {
  test("구독 색 10가지면 대문자, 아니면 FALLBACK_COLOR", () => {
    expect(presetColor("#ff3b30")).toBe("#FF3B30");
    expect(presetColor(" #34c759 ")).toBe("#34C759");
    expect(presetColor("#123456")).toBe("#007AFF");
    expect(presetColor("")).toBe("#007AFF");
  });

  test("아는 아이콘은 그대로, 모르면 FALLBACK_ICON", () => {
    expect(presetIcon("tv", (id) => id === "tv")).toBe("tv");
    expect(presetIcon("unknown", (id) => id === "tv")).toBe("play");
  });

  test("presetToForm과 같은 값", () => {
    const isKnownIcon = (id: string) => id === "tv";
    const f = presetToForm(netflix, defaultPlan(netflix, "KRW"), {
      locale: "ko",
      display: "KRW",
      today: new Date(2026, 11, 4),
      isKnownIcon,
    });
    expect(presetColor(netflix.color)).toBe(f.color);
    expect(presetIcon(netflix.icon, isKnownIcon)).toBe(f.icon);
  });
});

describe("presetPlanRows (확인 시트 요금제 행)", () => {
  test("요금제마다 이름과 그 요금제의 가격 (표시 통화가 없으면 다른 통화, 환산 없음)", () => {
    expect(presetPlanRows(claude, { locale: "ko", display: "KRW" })).toEqual([
      { id: "pro", name: "요금제", priceLabel: "₩29,000" },
      { id: "max", name: "요금제", priceLabel: "$100.00" },
    ]);
  });

  test("이름은 기기 언어 기준, 받은 순서 그대로", () => {
    expect(presetPlanRows(netflix, { locale: "en", display: "USD" })).toEqual([
      { id: "ads", name: "광고형 스탠다드", priceLabel: "₩5,500" },
      { id: "std", name: "Standard", priceLabel: "$15.49" },
    ]);
  });
});

describe("presetEditParams ([더 고치기]로 넘길 폼 값)", () => {
  test("넘긴 값으로 새 폼을 만들면 확인 시트의 폼과 같음", () => {
    const f = { ...presetToForm(netflix, netflix.plans[1], opts), paymentDate: "25" };
    const { form } = newSubscriptionForm(today, presetEditParams(f), {
      isKnownIcon: opts.isKnownIcon,
    });
    expect(form).toEqual(f);
  });

  test("달러 요금제도 금액·통화가 그대로 (Review Focus 1)", () => {
    const f = presetToForm(claude, claude.plans[1], opts);
    expect(presetEditParams(f)).toMatchObject({ price: "100.00", currency: "USD" });
    expect(
      newSubscriptionForm(today, presetEditParams(f), { isKnownIcon: opts.isKnownIcon }).form,
    ).toMatchObject({
      price: "100.00",
      currency: "USD",
      category: "productivity",
      color: "#FF9500",
      icon: "sparkles",
    });
  });

  test("결제일은 검사하지 않고 그대로 넘김 (빈 칸은 폼이 오늘로 채움)", () => {
    const f = presetToForm(netflix, netflix.plans[1], opts);
    expect(presetEditParams({ ...f, paymentDate: "0" }).paymentDate).toBe("0");
    expect(presetEditParams({ ...f, paymentDate: "" }).paymentDate).toBe("");
  });
});

describe("presetEditDayError ([더 고치기] 전에 시트에서 막을 결제일)", () => {
  const f = presetToForm(netflix, netflix.plans[1], opts);

  test("1~31은 통과", () => {
    expect(presetEditDayError({ ...f, paymentDate: "1" })).toBeUndefined();
    expect(presetEditDayError({ ...f, paymentDate: "31" })).toBeUndefined();
  });

  test("빈 칸은 통과 (폼이 오늘로 채움, 사용자가 넣은 값이 없음)", () => {
    expect(presetEditDayError({ ...f, paymentDate: "" })).toBeUndefined();
    expect(
      newSubscriptionForm(today, presetEditParams({ ...f, paymentDate: "" })).form.paymentDate,
    ).toBe(String(today.getDate()));
  });

  test("범위 밖은 오류: 폼으로 넘기면 오늘 날짜로 조용히 바뀌므로 시트에서 고치게 함", () => {
    expect(presetEditDayError({ ...f, paymentDate: "0" })).toBe("paymentDateRange");
    expect(presetEditDayError({ ...f, paymentDate: "32" })).toBe("paymentDateRange");
    // 막지 않으면 폼이 입력한 값 대신 오늘 날짜를 씀
    expect(
      newSubscriptionForm(today, presetEditParams({ ...f, paymentDate: "32" })).form.paymentDate,
    ).toBe(String(today.getDate()));
  });

  test("다른 칸의 오류는 보지 않음 (이름·요금은 폼에서 고침)", () => {
    expect(presetEditDayError({ ...f, price: "", paymentDate: "5" })).toBeUndefined();
  });
});

describe("parseCachedCatalog (Review Focus 3: 저장본)", () => {
  test("정상 저장본은 그대로", () => {
    const raw = JSON.parse(JSON.stringify({ version: "v", services: [netflix] }));
    expect(parseCachedCatalog(raw)).toEqual({ version: "v", services: [netflix] });
  });

  test("최상위 모양이 틀리면 null", () => {
    expect(parseCachedCatalog(null)).toBeNull();
    expect(parseCachedCatalog({ version: 1, services: [] })).toBeNull();
  });

  test("서비스가 하나도 없으면 null (새로 받게 함)", () => {
    expect(parseCachedCatalog({ version: "v", services: [] })).toBeNull();
  });

  test("이전 모양의 서비스가 하나라도 빠지면 null", () => {
    expect(
      parseCachedCatalog({ version: "v", services: [{ id: "old", name: "옛 모양", plans: [] }] }),
    ).toBeNull();
    expect(
      parseCachedCatalog({
        version: "v",
        services: [netflix, { id: "old", name: "옛 모양", plans: [] }],
      }),
    ).toBeNull();
  });

  test("요금제가 하나라도 빠지면 null", () => {
    expect(
      parseCachedCatalog({
        version: "v",
        services: [{ ...netflix, plans: [...netflix.plans, { id: "old", price: 1000 }] }],
      }),
    ).toBeNull();
  });
});

describe("readCachedCatalog · shouldReplaceCatalog (원본 저장본과 바꿀지 판단)", () => {
  // 이 빌드가 모르는 모양의 요금제 (예: 아직 지원하지 않는 통화 가격만 있음)
  const eurOnly = { id: "eur", names: { ko: "유럽" }, prices: { EUR: 9.99 }, isDefault: false };
  const rawWithUnknownPlan = JSON.parse(
    JSON.stringify({
      version: "V",
      services: [{ ...netflix, plans: [...netflix.plans, eurOnly] }],
    }),
  );

  test("빠진 것 없는 원본은 complete", () => {
    const raw = JSON.parse(JSON.stringify({ version: "V", services: [netflix] }));
    expect(readCachedCatalog(raw)).toEqual({
      catalog: { version: "V", services: [netflix] },
      complete: true,
    });
  });

  test("이 빌드가 모르는 요금제가 있으면 아는 것만 보여 주되 complete가 아님", () => {
    expect(readCachedCatalog(rawWithUnknownPlan)).toEqual({
      catalog: { version: "V", services: [netflix] },
      complete: false,
    });
  });

  test("이 빌드가 모르는 서비스가 있어도 아는 것만 보여 주되 complete가 아님", () => {
    const raw = { version: "V", services: [netflix, { id: "new", name: "새 모양", plans: [] }] };
    expect(readCachedCatalog(raw)).toEqual({
      catalog: { version: "V", services: [netflix] },
      complete: false,
    });
  });

  test("모양이 틀렸거나 남은 서비스가 없으면 null", () => {
    expect(readCachedCatalog(null)).toBeNull();
    expect(readCachedCatalog({ version: "V", services: [] })).toBeNull();
    expect(
      readCachedCatalog({ version: "V", services: [{ id: "old", name: "옛", plans: [] }] }),
    ).toBeNull();
  });

  test("같은 version이어도 저장본이 일부만 읽혔으면 새로 받은 목록으로 바꿈", () => {
    const cached = readCachedCatalog(rawWithUnknownPlan);
    const fresh = { version: "V", services: [netflix] };
    expect(shouldReplaceCatalog(cached, fresh)).toBe(true);
  });

  test("이전 빌드가 걸러 낸 행도 원본을 저장했으므로 새 빌드는 모두 읽음", () => {
    // 저장은 받은 원본 그대로이므로, 그 행을 아는 빌드라면 빠짐없이 읽혀 complete
    const withKnownPlan = JSON.parse(
      JSON.stringify({
        version: "V",
        services: [{ ...netflix, plans: [...netflix.plans, plan({ id: "new" })] }],
      }),
    );
    const cached = readCachedCatalog(withKnownPlan);
    expect(cached?.complete).toBe(true);
    expect(cached?.catalog.services[0]?.plans.map((p) => p.id)).toEqual(["ads", "std", "new"]);
  });

  test("빠진 것 없는 저장본은 version이 같으면 그대로, 다르면 바꿈", () => {
    const cached = readCachedCatalog({ version: "V", services: [netflix] });
    expect(shouldReplaceCatalog(cached, { version: "V", services: [netflix] })).toBe(false);
    expect(shouldReplaceCatalog(cached, { version: "W", services: [netflix] })).toBe(true);
  });

  test("저장본이 없으면 받은 목록으로, 받기에 실패하면 바꾸지 않음", () => {
    expect(shouldReplaceCatalog(null, { version: "V", services: [netflix] })).toBe(true);
    expect(shouldReplaceCatalog(readCachedCatalog(rawWithUnknownPlan), null)).toBe(false);
    expect(shouldReplaceCatalog(null, null)).toBe(false);
  });
});

describe("parseFetchedCatalog (받은 응답)", () => {
  test("정상 응답은 그대로", () => {
    const raw = JSON.parse(JSON.stringify({ version: "v", services: [netflix] }));
    expect(parseFetchedCatalog(raw)).toEqual({ version: "v", services: [netflix] });
  });

  test("최상위 모양이 틀리면 null", () => {
    expect(parseFetchedCatalog(null)).toBeNull();
    expect(parseFetchedCatalog({ foo: 1 })).toBeNull();
  });

  test("서비스가 모두 빠지면 null (저장본을 빈 목록으로 덮어쓰지 않게 함)", () => {
    expect(
      parseFetchedCatalog({
        version: "2027-01-01.1",
        services: [{ id: "netflix", name: "넷플릭스", plans: [{ id: "p", price: 1 }] }],
      }),
    ).toBeNull();
  });

  test("서비스가 하나도 없는 응답도 null", () => {
    expect(parseFetchedCatalog({ version: "v", services: [] })).toBeNull();
  });

  test("일부만 빠지면 남은 서비스로 씀 (새 모양의 행을 모르는 이전 빌드)", () => {
    expect(
      parseFetchedCatalog({
        version: "v",
        services: [netflix, { id: "new", name: "새 모양", plans: [] }],
      }),
    ).toEqual({ version: "v", services: [netflix] });
  });
});
