// 구독 추가 흐름이 화면 위에 띄우는 것들 (hooks/useAddSubscriptionFlow.ts의 상태를 그대로 그림)
// - Android: 추가 버튼(FAB)과 메뉴. 홈·결제 예정·분석에 있음 (DESIGN.md Buttons → Android FAB)
// - iOS: 추가 방법 시트. 추가 버튼은 하단 탭(GlassTabBar)에 있으므로 빈 화면의 버튼이 염
// - AI 촬영 횟수 소진 시트
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { AddSubscriptionFlow } from "../hooks/useAddSubscriptionFlow";
import { ANDROID_NAV_BAR } from "../navigations/tabBarInset";
import { useNoticeStore } from "../stores/useNoticeStore";
import AddFabMenu from "./AddFabMenu";
import AddMethodSheet from "./AddMethodSheet";
import AIPhotoLimitSheet from "./AIPhotoLimitSheet";
import { SNACKBAR_LIFT } from "./NoticeHost";

/** 스크롤 끝에서 FAB(56)와 위아래 16을 비키는 여백 (Android만 쓰임) */
export const FAB_CLEARANCE = 16 + 56 + 16;

export default function AddFlowOverlays({ add }: { add: AddSubscriptionFlow }) {
  return (
    <>
      {Platform.OS === "android" ? (
        <Fab add={add} />
      ) : (
        <AddMethodSheet
          visible={add.showAddMethodSheet}
          onClose={add.closeAddMethodSheet}
          onClosed={add.onAddMethodSheetClosed}
          onSelectCamera={add.handleSelectCamera}
          onSelectManual={add.handleSelectManual}
          onSelectPreset={add.handleSelectPreset}
          aiPhotoCount={add.aiPhotoCount}
        />
      )}
      <AIPhotoLimitSheet
        visible={add.showLimitModal}
        onClose={add.closeLimitModal}
        onClosed={add.onLimitSheetClosed}
        onWatchAd={add.watchAdAndNavigate}
        onManualInput={add.modalManualInput}
        isAdLoading={add.isAdLoading}
        canWatchAd={add.canWatchAd}
        nextResetDate={add.nextResetDate}
        refillCount={add.aiPhotoMaxCount}
      />
    </>
  );
}

function Fab({ add }: { add: AddSubscriptionFlow }) {
  const insets = useSafeAreaInsets();
  // Snackbar가 떠 있는 동안 FAB를 그 위로 올림 (M3)
  const snackbarShown = useNoticeStore((s) => s.current != null);
  const { closeAddMethodSheet } = add;
  // 메뉴를 열어 둔 채 탭을 옮기면 보이지 않는 메뉴가 뒤로 키를 가로채므로 화면을 떠날 때 닫음
  useFocusEffect(useCallback(() => closeAddMethodSheet, [closeAddMethodSheet]));
  return (
    <AddFabMenu
      open={add.showAddMethodSheet}
      onToggle={add.showAddMethodSheet ? closeAddMethodSheet : add.openAddMethodSheet}
      onClose={closeAddMethodSheet}
      onSelectCamera={add.chooseFromMenu(add.handleSelectCamera)}
      onSelectManual={add.chooseFromMenu(add.handleSelectManual)}
      onSelectPreset={add.chooseFromMenu(add.handleSelectPreset)}
      aiPhotoCount={add.aiPhotoCount}
      covered={add.showLimitModal}
      bottom={insets.bottom + ANDROID_NAV_BAR + 16}
      lift={snackbarShown ? SNACKBAR_LIFT : 0}
    />
  );
}
