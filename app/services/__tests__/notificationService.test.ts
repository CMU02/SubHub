// syncReminderLanguage: 앱을 켤 때와 언어를 바꿀 때 예약된 알림을 앱 언어로 다시 예약
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { STORAGE_KEYS } from "../../constants/storageKeys";

const storage = new Map<string, string>();
const scheduled = new Map<string, string>(); // 알림 id → 본문
const channelNames: string[] = [];
let permission = "granted";
let nextId = 0;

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
  cancelAllScheduledNotificationsAsync: async () => scheduled.clear(),
  scheduleNotificationAsync: async ({ content }: { content: { body: string } }) => {
    nextId += 1;
    scheduled.set(`new-${nextId}`, content.body);
    return `new-${nextId}`;
  },
}));
Object.assign(globalThis, { __DEV__: false });

const { syncReminderLanguage } = await import("../notificationService");

const OLD_BODY = "Netflix 결제일이 1일 후입니다. (13,500 KRW)";
const setEnabled = (enabled: boolean) =>
  storage.set(
    STORAGE_KEYS.NOTIFICATION_SETTINGS,
    JSON.stringify({ enabled, daysBefore: 1, hour: 9 }),
  );
const setLocale = (locale: string) => storage.set(STORAGE_KEYS.LOCALE_PREFERENCE, locale);
const bodies = () => [...scheduled.values()];

/** 예전 버전이 한국어로 예약해 둔 상태 (기록에 언어가 없음). 결제일은 오늘부터 10일 뒤 */
beforeEach(() => {
  storage.clear();
  scheduled.clear();
  channelNames.length = 0;
  permission = "granted";
  const payment = new Date();
  payment.setDate(payment.getDate() + 10);
  storage.set(
    STORAGE_KEYS.SUBSCRIPTIONS,
    JSON.stringify([
      {
        id: "a",
        serviceName: "Netflix",
        price: 13500,
        currency: "KRW",
        billingCycle: "monthly",
        paymentDate: payment.getDate(),
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ]),
  );
  storage.set(
    STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
    JSON.stringify([{ subscriptionId: "a", notificationId: "old", scheduledDate: "" }]),
  );
  scheduled.set("old", OLD_BODY);
  setEnabled(true);
  setLocale("en");
});

describe("syncReminderLanguage", () => {
  test("예전 버전이 예약한 한국어 알림과 채널 이름을 앱 언어로 바꿈", async () => {
    await syncReminderLanguage();
    expect(bodies()).toEqual(["Netflix ₩13,500 is due tomorrow"]);
    expect(channelNames).toEqual(["Payment reminders"]);
  });

  test("이미 앱 언어로 예약돼 있으면 다시 예약하지 않음", async () => {
    await syncReminderLanguage();
    const ids = [...scheduled.keys()];
    await syncReminderLanguage();
    expect([...scheduled.keys()]).toEqual(ids);
  });

  test("언어를 연달아 바꿔도 마지막 언어로 하나만 남음", async () => {
    const first = syncReminderLanguage();
    setLocale("ja");
    const second = syncReminderLanguage();
    await Promise.all([first, second]);
    expect(bodies()).toEqual(["明日、Netflix ₩13,500の支払いがあります"]);
  });

  test("알림이 꺼져 있거나 권한이 없거나 목록을 읽지 못하면 그대로 둠", async () => {
    setEnabled(false);
    await syncReminderLanguage();
    expect(bodies()).toEqual([OLD_BODY]);

    setEnabled(true);
    permission = "denied";
    await syncReminderLanguage();
    expect(bodies()).toEqual([OLD_BODY]);

    permission = "granted";
    storage.set(STORAGE_KEYS.SUBSCRIPTIONS, "[]");
    await syncReminderLanguage();
    expect(bodies()).toEqual([OLD_BODY]);
  });
});
