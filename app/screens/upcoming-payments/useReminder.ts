// 결제 알림 스위치 상태: 저장된 알림 설정 + OS 알림 권한
// - 켜기: 권한 요청 → 거부되면 스위치를 끈 채 "권한 꺼짐" 안내, 허용되면 설정 저장 후 모든 구독 알림 다시 예약
// - 끄기: 설정 저장 후 다시 예약 (설정이 꺼져 있으면 기존 알림만 모두 취소됨)
// - 설정 앱에서 권한을 허용하고 돌아오면 알림을 켬 (사용자가 켜려던 상태이므로)
// 개발 샘플일 때는 권한 요청·저장·예약 없이 화면 상태만 바꿈

import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Linking } from "react-native";
import { useTranslation } from "../../hooks/useTranslation";
import {
  getNotificationSettings,
  hasNotificationPermission,
  requestNotificationPermission,
  rescheduleAllNotifications,
  saveNotificationSettings,
} from "../../services/notificationService";
import { getSubscriptions } from "../../services/subscriptionService";
import type { DevUpcomingSample } from "./useUpcomingData";

export interface ReminderState {
  enabled: boolean;
  /** 알림 권한이 꺼져 있어 켤 수 없는 상태 */
  denied: boolean;
  busy: boolean;
  toggle: (next: boolean) => void;
  openSettings: () => void;
}

/** 설정을 저장한 뒤 저장된 구독 전체의 알림을 다시 예약 (꺼져 있으면 모두 취소만 됨) */
const applyReminder = async (enabled: boolean) => {
  const current = await getNotificationSettings();
  await saveNotificationSettings({ ...current, enabled });
  const response = await getSubscriptions();
  await rescheduleAllNotifications(response.success && response.data ? response.data : []);
};

export function useReminder(sample: DevUpcomingSample | null): ReminderState {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(false);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  // 켜기·끄기가 진행 중인지 (권한 창에서 돌아올 때 AppState 쪽과 겹쳐 두 번 예약하지 않도록)
  const inFlightRef = useRef(false);
  // AppState 콜백에서 최신 값을 읽기 위한 사본
  const deniedRef = useRef(false);
  useEffect(() => {
    deniedRef.current = denied;
  }, [denied]);

  // 샘플이 바뀌면 샘플의 스위치 상태로
  useEffect(() => {
    if (!sample) return;
    setEnabled(sample.reminderOn);
    setDenied(sample.denied);
  }, [sample]);

  /** 저장된 설정과 OS 권한을 읽어 스위치 상태를 맞춤 */
  const refresh = useCallback(async () => {
    const [settings, granted] = await Promise.all([
      getNotificationSettings(),
      hasNotificationPermission(),
    ]);
    // 설정은 켜져 있는데 OS 권한이 꺼졌으면 알림이 오지 않으므로 끈 상태 + 안내
    setEnabled(settings.enabled && granted);
    setDenied((prev) => (granted ? false : prev || settings.enabled));
    return granted;
  }, []);

  const enable = useCallback(async () => {
    await applyReminder(true);
    setEnabled(true);
    setDenied(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (sample) return;
      refresh().catch((error) => console.error("알림 설정 로드 오류:", error));
    }, [sample, refresh]),
  );

  // 설정 앱에서 돌아왔을 때: 권한을 허용했으면 켜려던 알림을 켬
  // (스위치로 권한 창을 띄운 경우에도 앱이 다시 active가 되므로, 진행 중이면 건너뛰어 두 번 예약하지 않음)
  useEffect(() => {
    if (sample) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !deniedRef.current || inFlightRef.current) return;
      inFlightRef.current = true;
      hasNotificationPermission()
        .then((granted) => (granted ? enable() : undefined))
        .catch((error) => console.error("알림 권한 확인 오류:", error))
        .finally(() => {
          inFlightRef.current = false;
        });
    });
    return () => subscription.remove();
  }, [sample, enable]);

  const toggle = useCallback(
    async (next: boolean) => {
      if (sample) {
        setEnabled(next);
        if (next) setDenied(false);
        return;
      }
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      // 스위치는 값을 바로 바꿔 둠 (기다리는 동안 OS 스위치가 이전 값으로 튀었다 돌아오지 않게).
      // 권한이 거부되거나 실패하면 되돌림
      setEnabled(next);
      setBusy(true);
      try {
        if (next) {
          const granted = await requestNotificationPermission();
          if (!granted) {
            setEnabled(false);
            setDenied(true);
            return;
          }
          await enable();
        } else {
          await applyReminder(false);
        }
      } catch (error) {
        console.error("알림 설정 변경 오류:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
        refresh().catch(() => {});
      } finally {
        inFlightRef.current = false;
        setBusy(false);
      }
    },
    [sample, enable, refresh, t],
  );

  const openSettings = useCallback(() => {
    Linking.openSettings().catch((error) => console.error("설정 열기 오류:", error));
  }, []);

  return { enabled, denied, busy, toggle, openSettings };
}
