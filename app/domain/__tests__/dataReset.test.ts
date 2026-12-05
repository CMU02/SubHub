import { describe, expect, test } from "bun:test";
import { STORAGE_KEYS } from "../../constants/storageKeys";
import { KEPT_KEYS, LEGACY_KEYS, WIPED_KEYS, wipeLocalData } from "../dataReset";

describe("모든 데이터 삭제", () => {
  test("저장소 키마다 지울지 남길지 정해져 있음 (새 키를 추가하면 여기서 정해야 함)", () => {
    const all = Object.values(STORAGE_KEYS).sort();
    const decided = [...WIPED_KEYS, ...KEPT_KEYS].sort();
    expect(decided).toEqual(all);
    expect(WIPED_KEYS.filter((k) => KEPT_KEYS.includes(k))).toEqual([]);
  });

  test("구독·닉네임·테마·언어·통화·알림 설정을 지움", () => {
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.SUBSCRIPTIONS);
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.NICKNAME);
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.THEME_PREFERENCE);
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.LOCALE_PREFERENCE);
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.CURRENCY_PREFERENCE);
    // v1과 같은 키라 v1에서 고른 통화가 그대로 이어짐
    expect(STORAGE_KEYS.CURRENCY_PREFERENCE).toBe("@subhub_currency_preference");
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.NOTIFICATION_SETTINGS);
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.SCHEDULED_NOTIFICATIONS);
  });

  test("인기 서비스 목록 저장본은 캐시라 함께 지움 (다음에 열 때 새로 받음)", () => {
    expect(WIPED_KEYS).toContain(STORAGE_KEYS.PRESET_CATALOG);
  });

  test("AI 촬영 횟수와 광고 충전 기록은 남김 (삭제로 촬영 횟수를 되돌릴 수 없게)", () => {
    expect(KEPT_KEYS).toEqual([
      STORAGE_KEYS.AI_PHOTO_COUNT,
      STORAGE_KEYS.AD_REWARD_COUNT,
      STORAGE_KEYS.AD_REWARD_DATE,
      STORAGE_KEYS.LAST_RESET_DATE,
    ]);
  });

  test("예전 버전이 남겼을 수 있는 키도 지움", () => {
    expect(LEGACY_KEYS).toContain("@subhub_first_launch");
    expect(LEGACY_KEYS.some((k) => KEPT_KEYS.includes(k as never))).toBe(false);
  });

  test("알림을 먼저 취소하고 지울 키만 지움", async () => {
    const calls: string[] = [];
    let removed: string[] = [];
    await wipeLocalData({
      cancelAllNotifications: async () => {
        calls.push("cancel");
      },
      removeKeys: async (keys) => {
        calls.push("remove");
        removed = keys;
      },
    });
    expect(calls).toEqual(["cancel", "remove"]);
    expect(removed.sort()).toEqual([...WIPED_KEYS, ...LEGACY_KEYS].sort());
  });

  test("지우다 실패하면 예외를 올림", async () => {
    await expect(
      wipeLocalData({
        cancelAllNotifications: async () => {},
        removeKeys: async () => {
          throw new Error("disk");
        },
      }),
    ).rejects.toThrow("disk");
  });
});
