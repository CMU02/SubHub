// 구독 저장 흐름 (추가 폼·인기 서비스 확인 시트 공용)
// - create: 구독을 만들고 → 알림이 켜져 있으면 결제 알림 예약(실패해도 계속) → 목록 새로 읽기
//   실패하면 오류 알림을 띄우고 null. 저장 중에 다시 부르면 바로 null (두 번 눌러도 하나만 생김)
// - finish: 방금 추가 표시 → 확인 알림 → 홈 탭으로 돌아감

import { useNavigation } from "@react-navigation/native";
import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
import type { AddFlowNavigationProp } from "../navigations/types";
import { schedulePaymentNotification } from "../services/notificationService";
import { createSubscription } from "../services/subscriptionService";
import { useAddCompletionStore } from "../stores/useAddCompletionStore";
import { showNotice } from "../stores/useNoticeStore";
import { useSubscriptionStore } from "../stores/useSubscriptionStore";
import type { CreateSubscriptionInput } from "../types/Subscription";
import { useTranslation } from "./useTranslation";

export interface CreateSubscriptionFlow {
  /** 구독을 저장하고 새 구독 id를 돌려줌. 실패하거나 저장 중이면 null */
  create: (input: CreateSubscriptionInput) => Promise<string | null>;
  saving: boolean;
  /** 저장을 마친 뒤 홈으로 돌아감 (id가 있으면 홈 결제 블록에 방금 추가로 표시) */
  finish: (newSubscriptionId: string | null) => void;
}

export const useCreateSubscription = (): CreateSubscriptionFlow => {
  const navigation = useNavigation<AddFlowNavigationProp>();
  const { t } = useTranslation();
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const create = useCallback(
    async (input: CreateSubscriptionInput): Promise<string | null> => {
      if (savingRef.current) return null;
      savingRef.current = true;
      setSaving(true);
      try {
        const result = await createSubscription(input);
        if (!result.success || !result.data) {
          Alert.alert(t("common.error"), t("addForm.saveError"));
          return null;
        }
        // 알림이 꺼져 있으면 schedulePaymentNotification이 아무것도 하지 않음
        try {
          await schedulePaymentNotification(result.data);
        } catch (error) {
          console.error("결제 알림 예약 오류:", error);
        }
        loadSubscriptions();
        return result.data.id;
      } catch (error) {
        console.error("구독 추가 오류:", error);
        Alert.alert(t("common.error"), t("addForm.saveError"));
        return null;
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [loadSubscriptions, t],
  );

  const finish = useCallback(
    (newSubscriptionId: string | null) => {
      // 홈이 방금 추가한 구독의 날을 펼쳐 "방금 추가"로 보여 줌 (홈을 떠나면 지움)
      if (newSubscriptionId) useAddCompletionStore.getState().markAdded(newSubscriptionId);
      showNotice(t("toast.subscriptionAdded"));
      // 시트·사진 촬영 화면을 모두 꺼내고 홈 탭을 엶
      navigation.popTo("MainTabs", { screen: "Home" });
    },
    [navigation, t],
  );

  return { create, saving, finish };
};
