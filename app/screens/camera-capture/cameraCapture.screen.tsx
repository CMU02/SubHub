// 사진 촬영 v2 화면 (Figma capture permission·camera·ocr-loading·ocr-failure)
// - 권한이 없으면 앱 테마를 따르는 권한 안내
// - 카메라 틀과 그 위의 스캔 중·실패 표시는 라이트·다크 모두 어두운 바탕 → ScopedTheme dark, 상태 표시줄은 밝은 글자
//   (상태 표시줄은 이 화면이 초점을 가질 때만 바꿈. 구독 추가 폼이 위에 뜨면 앱 테마로 돌아감)
// - 스캔 중·실패 표시는 scrim으로 화면 전체를 덮고(입력도 막음) 미리보기 가운데에 판을 띄움
// - AI 촬영 횟수 소진 시트는 앱 테마를 따름 (홈의 시트와 같은 모양)
import { useState, type RefObject } from "react";
import { View, type LayoutRectangle } from "react-native";
import { StatusBar } from "expo-status-bar";
import { ScopedTheme } from "uniwind";
import { CameraView, type CameraType } from "expo-camera";
import { useTranslation } from "../../hooks/useTranslation";
import CameraPermission from "../../components/v2/CameraPermission";
import { CameraBottomBar, CameraTopBar, Viewfinder } from "../../components/v2/CameraChrome";
import { CaptureFailureAlert, ScanningHud } from "../../components/v2/CaptureFeedback";
import AIPhotoLimitSheet from "../../components/v2/AIPhotoLimitSheet";

/** 권한 화면: 확인 중 / 물어보기 / 설정으로 보내기 / 허용됨 */
export type PermissionView = "loading" | "ask" | "settings" | "granted";

interface CameraCaptureScreenProps {
  cameraRef: RefObject<CameraView | null>;
  isFocused: boolean;
  /** 개발 상태: 카메라 대신 대체 미리보기 */
  devPreview: boolean;
  permissionView: PermissionView;
  onPermissionPrimary: () => void;
  facing: CameraType;
  onFlip: () => void;
  onClose: () => void;
  onShutter: () => void;
  onGallery: () => void;
  onManual: () => void;
  isProcessing: boolean;
  slow: boolean;
  failureOpen: boolean;
  onRetry: () => void;
  limitOpen: boolean;
  onCloseLimit: () => void;
  onLimitManual: () => void;
  onLimitClosed: () => void;
  onWatchAd: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  nextResetDate: Date | null;
  refillCount: number;
}

// 개발 상태에서만 대체 미리보기를 불러옴 (릴리스 번들에서 빠짐)
const DevPreview: (() => React.JSX.Element) | null = __DEV__ ? require("./devPreview").default : null;

export default function CameraCaptureScreen(props: CameraCaptureScreenProps) {
  const { t } = useTranslation();
  const { permissionView } = props;
  // 미리보기 영역 (맞춤 틀·스캔 판을 그 가운데에 둠)
  const [preview, setPreview] = useState<LayoutRectangle | null>(null);

  if (permissionView === "loading") {
    return <View className="flex-1 bg-background" />;
  }

  if (permissionView !== "granted") {
    const settings = permissionView === "settings";
    return (
      <CameraPermission
        title={t("capture.permissionTitle")}
        body={settings ? t("capture.permissionDeniedBody") : t("capture.permissionBody")}
        note={t("capture.privacyNote")}
        primaryLabel={settings ? t("capture.openSettings") : t("capture.allow")}
        manualLabel={t("capture.manual")}
        closeLabel={t("capture.close")}
        onPrimary={props.onPermissionPrimary}
        onManual={props.onManual}
        onClose={props.onClose}
      />
    );
  }

  const overlay = props.isProcessing || props.failureOpen;

  return (
    <>
      <ScopedTheme theme="dark">
        <View className="flex-1 bg-background">
          {props.isFocused ? <StatusBar style="light" /> : null}

          <CameraTopBar
            title={t("addSubscription.cameraGuideTitle")}
            subtitle={t("addSubscription.cameraGuideSubtitle")}
            closeLabel={t("capture.close")}
            flipLabel={t("capture.flip")}
            onClose={props.onClose}
            onFlip={props.onFlip}
            disabled={overlay}
          />

          <View
            className="flex-1 bg-surface-2 overflow-hidden"
            onLayout={(e) => setPreview(e.nativeEvent.layout)}
          >
            {props.devPreview && DevPreview ? (
              <DevPreview />
            ) : (
              <CameraView
                ref={props.cameraRef}
                facing={props.facing}
                style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
                // 다른 화면이 위에 있으면 카메라를 멈춤
                active={props.isFocused}
              />
            )}
            {preview ? <Viewfinder width={preview.width} height={preview.height} /> : null}
          </View>

          <CameraBottomBar
            note={t("capture.privacyNote")}
            shutterLabel={t("capture.shutter")}
            shutterHint={t("capture.shutterHint")}
            galleryLabel={t("capture.gallery")}
            galleryHint={t("capture.galleryHint")}
            onShutter={props.onShutter}
            onGallery={props.onGallery}
            disabled={overlay}
          />

          {overlay ? (
            <View className="absolute inset-0 bg-scrim">
              {preview ? (
                <View
                  className="absolute left-0 right-0 items-center justify-center px-6"
                  style={{ top: preview.y, height: preview.height }}
                >
                  {props.failureOpen ? (
                    <CaptureFailureAlert
                      title={t("capture.failTitle")}
                      message={t("capture.failMessage")}
                      retryLabel={t("capture.retry")}
                      manualLabel={t("capture.manual")}
                      onRetry={props.onRetry}
                      onManual={props.onManual}
                    />
                  ) : (
                    <ScanningHud
                      label={t("capture.scanning")}
                      accessibilityLabel={t("capture.scanningA11y")}
                      slowLabel={props.slow ? t("capture.scanningSlow") : undefined}
                    />
                  )}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScopedTheme>

      <AIPhotoLimitSheet
        visible={props.limitOpen}
        onClose={props.onCloseLimit}
        onClosed={props.onLimitClosed}
        onWatchAd={props.onWatchAd}
        onManualInput={props.onLimitManual}
        isAdLoading={props.isAdLoading}
        canWatchAd={props.canWatchAd}
        nextResetDate={props.nextResetDate}
        refillCount={props.refillCount}
      />
    </>
  );
}
