// ⚠️ 개발 전용: 촬영 & 피드백 화면(Figma capture permission·camera·ocr-loading·ocr-failure·ai-limit·completion)을
// 앱을 켜자마자 열어 보는 스위치. 시뮬레이터에는 카메라가 없으므로 카메라 화면은 대체 미리보기 위에 그림.
// - AppNaviContainer·cameraCapture.logic·useAddSubscriptionFlow·home/devSample·NoticeHost가 `__DEV__` 분기 안에서만
//   require하므로 릴리스 번들에는 들어가지 않음
// - 이 스위치로 연 화면은 저장소에 쓰지 않고, 실제 광고·OCR 요청도 보내지 않음 (셔터·갤러리·광고 버튼은 아무것도 하지 않음)
// 지울 때: 이 파일과 위 파일들의 __DEV__ 분기만 지우면 됨

/**
 * 앱을 켤 때 열 상태. 평소에는 null
 * - permission: 카메라 권한 안내 / permissionDenied: 거부 뒤 설정 열기 안내
 * - camera: 카메라 화면 / scanning: 스캔 중 / scanningSlow: 5초 넘게 걸리는 스캔 / failure: 글자를 읽지 못함
 * - limit: 홈 + AI 촬영 횟수 소진 시트
 * - completion: 홈(기본 6개, ChatGPT Plus가 방금 추가) + 확인 알림 (사라지지 않게 고정)
 */
export type DevCaptureState =
  | "permission"
  | "permissionDenied"
  | "camera"
  | "scanning"
  | "scanningSlow"
  | "failure"
  | "limit"
  | "completion";
export const DEV_CAPTURE_AT_LAUNCH = null as DevCaptureState | null;

/** 확인 알림을 사라지지 않게 고정 (스크린샷용). completion 상태에서만 켜짐 */
export const DEV_NOTICE_PINNED = DEV_CAPTURE_AT_LAUNCH === "completion";

/** 카메라 화면 위에서 여는 상태인지 (AppNaviContainer가 카메라 화면을 처음 화면으로 쌓음) */
export const opensCamera = (state: DevCaptureState | null): boolean =>
  state != null && state !== "limit" && state !== "completion";

/** 카메라 화면이 한 번만 씀: 다시 열면 평소 상태 */
let captureUsed = false;
export const takeCaptureState = (): DevCaptureState | null => {
  if (captureUsed || !opensCamera(DEV_CAPTURE_AT_LAUNCH)) return null;
  captureUsed = true;
  return DEV_CAPTURE_AT_LAUNCH;
};

/** 홈 첫 렌더에서 횟수 소진 시트를 열지 (한 번) */
let limitUsed = false;
export const takeLimitSheetAtLaunch = (): boolean => {
  if (limitUsed || DEV_CAPTURE_AT_LAUNCH !== "limit") return false;
  limitUsed = true;
  return true;
};

/** 홈 샘플: 횟수 소진 시트 뒤는 Figma 기본 6개, 추가 완료는 방금 추가한 구독이 있는 6개 */
export const devHomeSampleAtLaunch = (): "default" | "completion" | null =>
  DEV_CAPTURE_AT_LAUNCH === "limit"
    ? "default"
    : DEV_CAPTURE_AT_LAUNCH === "completion"
      ? "completion"
      : null;

/** 앱을 켤 때 확인 알림을 한 번 띄울지 */
let noticeUsed = false;
export const takeLaunchNotice = (): boolean => {
  if (noticeUsed || DEV_CAPTURE_AT_LAUNCH !== "completion") return false;
  noticeUsed = true;
  return true;
};
