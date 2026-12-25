// 구독 삭제 확인과 결과 알림 (구독 상세, 홈의 꾹 누르기 메뉴)
// iOS는 OS 액션 시트를 바로 띄우고, Android는 dialog 값을 components/ConfirmDialog에 넘겨 M3 대화상자로 그림
import { useCallback, useState } from "react";
// biome-ignore lint/correctness/useReactNativePlatformComponents: ActionSheetIOS는 Platform.OS === "ios"일 때만 부름
import { ActionSheetIOS, Alert, Platform } from "react-native";
import { useCSSVariable } from "uniwind";
import { useTheme } from "../context/ThemeProvider";
import { showNotice } from "../stores/useNoticeStore";
import type { Subscription } from "../types/Subscription";
import { useTranslation } from "./useTranslation";

interface Options {
  /** 실제로 지움. 성공 여부 */
  remove: (subscription: Subscription) => Promise<boolean>;
  onDeleted?: () => void;
}

export function useConfirmDelete({ remove, onDeleted }: Options) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const brandInk = useCSSVariable("--color-brand-ink") as string;
  const [open, setOpen] = useState(false);
  // 대화상자가 사라지는 동안에도 이름이 남도록 닫을 때 지우지 않음
  const [target, setTarget] = useState<Subscription | null>(null);

  const confirm = useCallback(
    async (subscription: Subscription) => {
      setOpen(false);
      if (!(await remove(subscription))) {
        Alert.alert(t("common.error"), t("detail.deleteError"));
        return;
      }
      showNotice(t("detail.deleted"));
      onDeleted?.();
    },
    [remove, onDeleted, t],
  );

  const ask = useCallback(
    (subscription: Subscription) => {
      if (Platform.OS !== "ios") {
        setTarget(subscription);
        setOpen(true);
        return;
      }
      // iOS: 아래에서 올라오는 OS 액션 시트 (Figma detail-delete-ios). 취소는 brand-ink, 삭제는 OS 위험 색
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: t("detail.deleteTitle", { name: subscription.serviceName }),
          message: t("detail.deleteMessage"),
          options: [t("detail.delete"), t("detail.cancel")],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
          tintColor: brandInk,
          userInterfaceStyle: isDark ? "dark" : "light",
        },
        (index) => {
          if (index === 0) confirm(subscription);
        },
      );
    },
    [t, brandInk, isDark, confirm],
  );

  return {
    ask,
    dialog: {
      open,
      name: target?.serviceName ?? "",
      onOpenChange: setOpen,
      onConfirm: () => {
        if (target) confirm(target);
      },
    },
  };
}
