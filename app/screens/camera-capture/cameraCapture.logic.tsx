// 사진 촬영 v2: 권한 → 촬영(또는 사진 보관함) → OCR → 구독 추가 폼
// - 권한: 처음에는 [권한 허용하기]로 OS에 물음. 다시 물을 수 없으면 [설정 열기] → OS 설정, 앱으로 돌아오면 권한을 다시 읽음
// - 촬영 전에 AI 촬영 횟수를 확인하고, 없으면 AI 촬영 횟수 소진 시트(광고 보고 1회 더 촬영 / 직접 입력)
// - OCR 성공 시 횟수를 줄이고 결과(이름·금액·주기·결제일·인기 서비스 색·아이콘)를 폼으로 넘김
// - 실패하면 종류별 알림 (다시 시도 / 직접 입력): 못 읽음 "글자를 읽지 못했어요", 요청 제한·하루 상한 "지금은 분석할 수 없어요",
//   서버 오류·연결 실패·시간 초과 "연결하지 못했어요". 어느 실패든 횟수는 줄이지 않음
// - 스캔 중에 닫거나(Android 뒤로 키) 화면을 떠나면 결과를 버림

import { useFocusEffect, useIsFocused, useNavigation } from "@react-navigation/native";
import { type CameraType, type CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, BackHandler, Linking } from "react-native";
import { ocrToCaptured } from "../../domain/ocr";
import { nextResetDateOf } from "../../hooks/useAddSubscriptionFlow";
import { useOCRMutation } from "../../hooks/useOCRMutation";
import { useTranslation } from "../../hooks/useTranslation";
import type { RootStackNavigationProp } from "../../navigations/types";
import { useAIPhotoStore } from "../../stores/useAIPhotoStore";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import CameraCaptureScreen, {
  type CaptureFailure,
  type PermissionView,
} from "./cameraCapture.screen";

type DevSample = typeof import("./devSample");
// 개발 빌드에서만 샘플 모듈을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const dev: DevSample | null = __DEV__ ? require("./devSample") : null;

/** 이 시간이 지나도 스캔 중이면 "조금 더 걸리고 있어요" */
const SLOW_AFTER_MS = 5000;

export default function CameraCaptureLogic() {
  const navigation = useNavigation<RootStackNavigationProp<"CameraCapture">>();
  const isFocused = useIsFocused();
  const { t, locale } = useTranslation();
  const { displayCurrency } = useDisplayCurrency();
  const cameraRef = useRef<CameraView>(null);

  // 개발 상태로 열었는지. 이 상태에서는 실제 촬영·OCR·광고를 하지 않음
  const [devState] = useState(() => dev?.takeCaptureState() ?? null);

  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [failure, setFailure] = useState<CaptureFailure | null>(
    devState === "failure" ? "unreadable" : null,
  );
  const [limitOpen, setLimitOpen] = useState(false);
  const [slow, setSlow] = useState(devState === "scanningSlow");
  const busyRef = useRef(false);
  // 스캔 도중 화면을 떠나면 늦게 온 결과로 폼을 열지 않음
  const cancelledRef = useRef(false);
  // 진행 중인 분석 요청을 끊는 컨트롤러. 화면을 닫거나 떠나면 업로드와 자동 재시도를 멈춤
  const abortRef = useRef<AbortController | null>(null);
  // 화면을 닫았거나 떠났는지. 촬영·사진 선택을 기다리는 사이에 닫혀도 늦게 온 사진을 보내지 않게 함
  // (cancelledRef와 달리 새 스캔이 되돌리지 않음)
  const closedRef = useRef(false);

  const ocrMutation = useOCRMutation();
  const isProcessing =
    ocrMutation.isPending || devState === "scanning" || devState === "scanningSlow";

  const { isAdLoading, canWatchAd, maxCount, lastResetDate } = useAIPhotoStore();

  // 설정 앱에서 권한을 바꾸고 돌아오면 다시 읽음
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  useEffect(() => {
    if (!ocrMutation.isPending) return;
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [ocrMutation.isPending]);

  useEffect(() => {
    cancelledRef.current = false;
    closedRef.current = false;
    return () => {
      cancelledRef.current = true;
      closedRef.current = true;
      abortRef.current?.abort();
    };
  }, []);

  const close = useCallback(() => {
    // 스캔 중이 아니어도(촬영을 기다리는 중 등) 닫힘을 먼저 표시하고 진행 중인 요청을 끊음
    closedRef.current = true;
    cancelledRef.current = true;
    abortRef.current?.abort();
    if (ocrMutation.isPending) ocrMutation.reset();
    navigation.goBack();
  }, [navigation, ocrMutation]);

  const goManual = useCallback(() => {
    setFailure(null);
    navigation.navigate("AddSubscription", {});
  }, [navigation]);

  // Android 뒤로 키: 실패 알림이 떠 있으면 알림만 닫고(다시 시도), 스캔 중이면 스캔을 버리고 닫음
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (failure != null) {
          setFailure(null);
          return true;
        }
        if (ocrMutation.isPending) {
          close();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [failure, ocrMutation.isPending, close]),
  );

  /** 촬영 횟수가 남았는지. 없으면 횟수 소진 시트를 엶 */
  const ensureCount = (): boolean => {
    if (useAIPhotoStore.getState().hasRemainingCount) return true;
    setLimitOpen(true);
    return false;
  };

  /**
   * 이미지를 OCR API로 처리하고 결과를 구독 추가 폼으로 넘김
   */
  const processImageWithOCR = async (imageUri: string) => {
    if (closedRef.current || !ensureCount()) return;
    cancelledRef.current = false;
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const outcome = await ocrMutation.mutateAsync({ imageUri, signal: controller.signal });
      if (cancelledRef.current) return;

      switch (outcome.kind) {
        case "ok": {
          // OCR 성공 시점에 횟수 차감 (구독 저장 여부와 무관)
          await useAIPhotoStore.getState().decrementCount();
          navigation.navigate("AddSubscription", {
            ...ocrToCaptured(outcome.result, { locale, display: displayCurrency }),
            parsedTexts: [],
            fromAICapture: true,
          });
          return;
        }
        case "unreadable":
          setFailure("unreadable");
          return;
        case "unavailable":
          setFailure("unavailable");
          return;
        case "error":
          setFailure("connection");
          return;
      }
    } catch (error) {
      if (cancelledRef.current) return;
      // 결과 내용은 담기지 않음 (연결 실패·리사이즈 실패 등). 재시도는 React Query가 이미 함
      console.error("[CameraCapture] OCR 처리 중 예외 발생:", error);
      setFailure("connection");
    }
  };

  // 한 번에 하나만: 셔터를 연달아 눌러도 OCR을 두 번 보내지 않음
  const runOnce = async (task: () => Promise<void>) => {
    if (busyRef.current || isProcessing || devState) return;
    busyRef.current = true;
    try {
      await task();
    } finally {
      busyRef.current = false;
    }
  };

  const takePicture = () =>
    runOnce(async () => {
      if (!ensureCount()) return;
      if (!cameraRef.current) {
        console.error("[CameraCapture] 카메라 참조가 없습니다");
        return;
      }
      try {
        const photo = await cameraRef.current.takePictureAsync();
        if (photo?.uri) await processImageWithOCR(photo.uri);
      } catch (error) {
        console.error("[CameraCapture] 사진 촬영 실패:", error);
        Alert.alert(t("common.error"), t("capture.captureError"));
      }
    });

  const pickFromGallery = () =>
    runOnce(async () => {
      if (!ensureCount()) return;
      try {
        // 시스템 사진 선택기는 별도 사진첩 권한 없이 선택한 이미지에만 접근함
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          quality: 1,
        });
        if (!result.canceled && result.assets?.length) {
          await processImageWithOCR(result.assets[0].uri);
        }
      } catch (error) {
        console.error("[CameraCapture] 갤러리 이미지 선택 실패:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
      }
    });

  /** [광고 보고 1회 더 촬영]: 보상을 받으면 시트를 닫고 카메라에 머묾 (다시 셔터를 누르면 촬영) */
  const watchAd = async () => {
    if (devState) return;
    const store = useAIPhotoStore.getState();
    if (!store.canWatchAd) {
      Alert.alert(t("common.info"), t("aiPhoto.dailyAdLimitReached"));
      return;
    }
    if (!store.isAdLoaded) {
      Alert.alert(t("common.error"), t("aiPhoto.adLoadingError"));
      return;
    }
    await store.showAd(() => {
      store.incrementCount();
      setLimitOpen(false);
    });
  };

  // 권한 화면 상태
  const devPermission: PermissionView | null =
    devState === "permission"
      ? "ask"
      : devState === "permissionDenied"
        ? "settings"
        : devState
          ? "granted"
          : null;
  const permissionView: PermissionView =
    devPermission ??
    (!permission
      ? "loading"
      : permission.granted
        ? "granted"
        : permission.canAskAgain
          ? "ask"
          : "settings");

  const onPermissionPrimary = () => {
    if (devState) return;
    if (permissionView === "settings") Linking.openSettings();
    else requestPermission();
  };

  // 시트로 직접 입력: 시트가 내려간 뒤 폼을 띄움 (iOS는 모달이 내려가는 중 다른 모달을 무시함)
  const limitPendingRef = useRef<(() => void) | null>(null);

  return (
    <CameraCaptureScreen
      cameraRef={cameraRef}
      isFocused={isFocused}
      devPreview={devState != null}
      permissionView={permissionView}
      onPermissionPrimary={onPermissionPrimary}
      facing={facing}
      onFlip={() => setFacing((f) => (f === "back" ? "front" : "back"))}
      onClose={close}
      onShutter={takePicture}
      onGallery={pickFromGallery}
      onManual={goManual}
      isProcessing={isProcessing}
      slow={slow}
      failure={failure}
      onRetry={() => setFailure(null)}
      limitOpen={limitOpen}
      onCloseLimit={() => setLimitOpen(false)}
      onLimitManual={() => {
        limitPendingRef.current = goManual;
        setLimitOpen(false);
      }}
      onLimitClosed={() => {
        const action = limitPendingRef.current;
        limitPendingRef.current = null;
        action?.();
      }}
      onWatchAd={watchAd}
      isAdLoading={isAdLoading}
      canWatchAd={canWatchAd}
      nextResetDate={nextResetDateOf(lastResetDate)}
      refillCount={maxCount}
    />
  );
}
