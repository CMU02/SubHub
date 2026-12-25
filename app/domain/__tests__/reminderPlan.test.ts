// 결제 알림 예약 계획 (domain/reminderPlan.ts): 어떤 결제의 알림을 언제로 예약할지
import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import {
  MAX_REMINDERS,
  planReminders,
  reminderSyncStamp,
  shouldRefillReminders,
} from "../reminderPlan";

const timing = { daysBefore: 1, hour: 9 };

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: "a",
  userId: "local",
  serviceName: "Netflix",
  price: 13500,
  currency: "KRW",
  billingCycle: "monthly",
  paymentDate: 15,
  createdAt: new Date(2026, 0, 15).toISOString(),
  updatedAt: new Date(2026, 0, 15).toISOString(),
  ...over,
});

const two = (n: number) => String(n).padStart(2, "0");
const at = (d: Date) =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
const times = (subs: Subscription[], now: Date, t = timing) =>
  planReminders(subs, t, now).map((r) => at(r.notifyAt));

describe("planReminders", () => {
  test("매월 결제는 앞으로 6개월의 전날 9시마다", () => {
    expect(times([sub()], new Date(2026, 0, 10, 12))).toEqual([
      "2026-01-14 09:00",
      "2026-02-14 09:00",
      "2026-03-14 09:00",
      "2026-04-14 09:00",
      "2026-05-14 09:00",
      "2026-06-14 09:00",
    ]);
  });

  test("31일 결제는 짧은 달에서 말일 전날로 맞춤", () => {
    expect(times([sub({ paymentDate: 31 })], new Date(2027, 0, 1)).slice(0, 4)).toEqual([
      "2027-01-30 09:00",
      "2027-02-27 09:00",
      "2027-03-30 09:00",
      "2027-04-29 09:00",
    ]);
  });

  test("1일 결제는 전달 말일에 알림", () => {
    expect(times([sub({ paymentDate: 1 })], new Date(2026, 1, 10))[0]).toBe("2026-02-28 09:00");
  });

  test("매주 결제는 매주", () => {
    // 2026-12-24는 목요일, 결제는 금요일(5)
    const plan = times(
      [sub({ billingCycle: "weekly", paymentDate: undefined, paymentWeekday: 5 })],
      new Date(2026, 11, 24, 8),
    );
    expect(plan.slice(0, 3)).toEqual(["2026-12-24 09:00", "2026-12-31 09:00", "2027-01-07 09:00"]);
    expect(plan).toHaveLength(26);
  });

  test("매년 결제는 6개월보다 멀어도 다음 한 번은 예약", () => {
    const yearly = sub({ billingCycle: "yearly" });
    expect(times([yearly], new Date(2026, 0, 10))).toEqual(["2026-01-14 09:00"]);
    expect(times([yearly], new Date(2026, 0, 20))).toEqual(["2027-01-14 09:00"]);
    // 이번 알림 시각이 지났으면 내년 것
    expect(times([yearly], new Date(2026, 0, 14, 10))).toEqual(["2027-01-14 09:00"]);
  });

  test("알림 시각이 지난 결제는 건너뛰고 다음 결제부터", () => {
    expect(times([sub()], new Date(2026, 0, 14, 8, 59))[0]).toBe("2026-01-14 09:00");
    expect(times([sub()], new Date(2026, 0, 14, 9, 0))[0]).toBe("2026-02-14 09:00");
  });

  test("오늘 결제: 전날 알림은 다음 달부터, 당일 알림은 9시 전이면 오늘", () => {
    const today = new Date(2026, 0, 15, 7);
    expect(times([sub()], today)[0]).toBe("2026-02-14 09:00");
    const [first] = planReminders([sub()], { daysBefore: 0, hour: 9 }, today);
    expect([at(first.notifyAt), first.daysUntil]).toEqual(["2026-01-15 09:00", 0]);
  });

  test("알림마다 구독과 결제까지 남은 날을 함께 돌려줌", () => {
    const [first] = planReminders([sub()], { daysBefore: 3, hour: 9 }, new Date(2026, 0, 1));
    expect(first.subscription.id).toBe("a");
    expect([at(first.notifyAt), first.daysUntil]).toEqual(["2026-01-12 09:00", 3]);
  });

  test("여러 구독을 합쳐 가까운 순으로 60개까지", () => {
    const now = new Date(2026, 0, 1);
    const many = Array.from({ length: 25 }, (_, i) => sub({ id: `s${i}`, paymentDate: i + 3 }));
    const plan = planReminders(many, timing, now);
    expect(MAX_REMINDERS).toBe(60);
    expect(plan).toHaveLength(60);
    const stamps = plan.map((r) => r.notifyAt.getTime());
    expect(stamps).toEqual([...stamps].sort((a, b) => a - b));
    // 1·2월 25개씩 + 3월 앞의 10개
    expect(at(plan[59].notifyAt)).toBe("2026-03-11 09:00");
  });

  test("구독이 없거나 결제일을 알 수 없으면 빈 목록", () => {
    expect(planReminders([], timing, new Date(2026, 0, 1))).toEqual([]);
    expect(times([sub({ paymentDate: undefined })], new Date(2026, 0, 1))).toEqual([]);
  });
});

describe("reminderSyncStamp", () => {
  test("같은 날 같은 언어면 같고, 날이나 언어가 바뀌면 다름", () => {
    const stamp = reminderSyncStamp(new Date(2026, 11, 24, 0, 1), "ko");
    expect(reminderSyncStamp(new Date(2026, 11, 24, 23, 59), "ko")).toBe(stamp);
    expect(reminderSyncStamp(new Date(2026, 11, 25), "ko")).not.toBe(stamp);
    expect(reminderSyncStamp(new Date(2026, 11, 24), "en")).not.toBe(stamp);
  });
});

describe("shouldRefillReminders", () => {
  const stamp = "2026-12-25 ko";
  const filledToday = {
    force: false,
    savedStamp: stamp,
    stamp,
    osMayDropReminders: true,
    filledSinceLaunch: true,
  };

  test("오늘 지금 언어로 채웠고 이번에 켠 뒤에도 채웠으면 그대로 둠", () => {
    expect(shouldRefillReminders(filledToday)).toBe(false);
  });

  test("구독·설정이 바뀌었거나, 기록이 없거나, 날·언어가 바뀌었으면 다시 채움", () => {
    expect(shouldRefillReminders({ ...filledToday, force: true })).toBe(true);
    expect(shouldRefillReminders({ ...filledToday, savedStamp: null })).toBe(true);
    expect(shouldRefillReminders({ ...filledToday, savedStamp: "2026-12-24 ko" })).toBe(true);
    expect(shouldRefillReminders({ ...filledToday, savedStamp: "2026-12-25 en" })).toBe(true);
  });

  test("앱을 새로 켠 뒤 첫 번째: OS가 예약을 지울 수 있는 기기(Android)만 다시 채움", () => {
    const launched = { ...filledToday, filledSinceLaunch: false };
    expect(shouldRefillReminders(launched)).toBe(true);
    expect(shouldRefillReminders({ ...launched, osMayDropReminders: false })).toBe(false);
  });
});
