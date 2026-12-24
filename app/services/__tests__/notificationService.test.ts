// syncReminders: 결제 알림을 모두 취소하고 저장된 구독으로 다시 채움 (하루 한 번, 바뀐 것이 있으면 바로)
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { STORAGE_KEYS } from "../../constants/storageKeys";

const storage = new Map<string, string>();
const scheduled = new Map<string, { id: string; body: string }>(); // 알림 id → 구독 id와 본문
const channelNames: string[] = [];
let permission = "granted";
let nextId = 0;
let cancelError: Error | null = null;

interface ScheduledContent {
  body: string;
  data: { subscriptionId: string };
}

mock.module("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => storage.get(key) ?? null,
    setItem: async (key: string, value: string) => void storage.set(key, value),
    removeItem: async (key: string) => void storage.delete(key),
  },
}));
mock.module("react-native", () => ({ Platform: { OS: "android" } }));
mock.module("expo-notifications", () => ({
  AndroidImportance: { HIGH: 6 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  setNotificationHandler: () => {},
  getPermissionsAsync: async () => ({ status: permission }),
  setNotificationChannelAsync: async (_id: string, channel: { name: string }) =>
    void channelNames.push(channel.name),
  cancelAllScheduledNotificationsAsync: async () => {
    if (cancelError) throw cancelError;
    scheduled.clear();
  },
  scheduleNotificationAsync: async ({ content }: { content: ScheduledContent }) => {
    nextId += 1;
    scheduled.set(`new-${nextId}`, { id: content.data.subscriptionId, body: content.body });
    return `new-${nextId}`;
  },
}));
Object.assign(globalThis, { __DEV__: false });

const { cancelAllReminders, syncReminders } = await import("../notificationService");

const OLD_BODY = "Netflix 결제일이 1일 후입니다. (13,500 KRW)";
const setEnabled = (enabled: boolean) =>
  storage.set(
    STORAGE_KEYS.NOTIFICATION_SETTINGS,
    JSON.stringify({ enabled, daysBefore: 1, hour: 9 }),
  );
const setLocale = (locale: string) => storage.set(STORAGE_KEYS.LOCALE_PREFERENCE, locale);
const setSubscriptions = (...ids: string[]) => {
  // 결제일은 오늘부터 10일 뒤
  const payment = new Date();
  payment.setDate(payment.getDate() + 10);
  const list = ids.map((id) => ({
    id,
    serviceName: "Netflix",
    price: 13500,
    currency: "KRW",
    billingCycle: "monthly",
    paymentDate: payment.getDate(),
    createdAt: "2026-01-01T00:00:00.000Z",
  }));
  storage.set(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(list));
};
const bodies = () => new Set([...scheduled.values()].map((n) => n.body));
const countOf = (id: string) => [...scheduled.values()].filter((n) => n.id === id).length;
const keys = () => [...scheduled.keys()];

/** 예전 버전이 한국어로 하나만 예약해 둔 상태 (기록은 알림 id 목록) */
beforeEach(() => {
  storage.clear();
  scheduled.clear();
  channelNames.length = 0;
  permission = "granted";
  cancelError = null;
  setSubscriptions("a");
  storage.set(
    STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
    JSON.stringify([{ subscriptionId: "a", notificationId: "old", scheduledDate: "" }]),
  );
  scheduled.set("old", { id: "a", body: OLD_BODY });
  setEnabled(true);
  setLocale("en");
});

describe("syncReminders", () => {
  test("예전 버전의 알림을 지우고 앞으로 여러 달을 앱 언어로 예약", async () => {
    await syncReminders();
    expect(bodies()).toEqual(new Set(["Netflix ₩13,500 is due tomorrow"]));
    expect(countOf("a")).toBeGreaterThanOrEqual(5);
    expect(channelNames).toEqual(["Payment reminders"]);
  });

  test("같은 날 다시 부르면 그대로 두고, 날이 바뀌었으면 다시 채움", async () => {
    await syncReminders();
    const before = keys();
    await syncReminders();
    expect(keys()).toEqual(before);

    storage.set(STORAGE_KEYS.SCHEDULED_NOTIFICATIONS, "2026-1-1 en");
    await syncReminders();
    expect(keys()).not.toEqual(before);
    expect(keys()).toHaveLength(before.length);
  });

  test("언어를 연달아 바꿔도 마지막 언어로 한 벌만 남음", async () => {
    await syncReminders();
    const count = scheduled.size;
    setLocale("ko");
    const first = syncReminders();
    setLocale("ja");
    await Promise.all([first, syncReminders()]);
    expect(bodies()).toEqual(new Set(["明日、Netflix ₩13,500の支払いがあります"]));
    expect(scheduled.size).toBe(count);
  });

  test("구독을 추가·삭제하면 같은 날이라도 바로 맞춤", async () => {
    await syncReminders();
    setSubscriptions("a", "b");
    await syncReminders({ force: true });
    expect(countOf("b")).toBe(countOf("a"));
    expect(countOf("b")).toBeGreaterThan(0);

    setSubscriptions("b");
    await syncReminders({ force: true });
    expect(countOf("a")).toBe(0);
    expect(countOf("b")).toBeGreaterThan(0);

    setSubscriptions();
    await syncReminders({ force: true });
    expect(scheduled.size).toBe(0);
  });

  test("알림을 끄면 모두 취소", async () => {
    await syncReminders();
    setEnabled(false);
    await syncReminders({ force: true });
    expect(scheduled.size).toBe(0);
  });

  test("권한이 없으면 취소만 하고, 다시 허용하고 돌아오면 채움", async () => {
    permission = "denied";
    await syncReminders();
    expect(scheduled.size).toBe(0);
    permission = "granted";
    await syncReminders();
    expect(countOf("a")).toBeGreaterThan(0);
  });
});

describe("cancelAllReminders", () => {
  test("예약 중에 불러도 하나도 남지 않음", async () => {
    await Promise.all([syncReminders(), cancelAllReminders()]);
    expect(scheduled.size).toBe(0);
  });

  test("실패하면 예외를 올리고, 다음 예약은 계속 됨", async () => {
    cancelError = new Error("취소 실패");
    await expect(cancelAllReminders()).rejects.toThrow("취소 실패");
    cancelError = null;
    await syncReminders();
    expect(countOf("a")).toBeGreaterThan(0);
  });
});
