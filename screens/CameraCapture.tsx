import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState, useEffect } from "react";
import PermissionScreen from "../components/camera-capture/PermissionScreen";
import styled from "styled-components";
import { View, Text, Alert } from "react-native";
import CameraControl from "../components/camera-capture/CameraControl";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import * as ImagePicker from "expo-image-picker";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import OCRFailureModal from "../components/OCRFailureModal";
import OCRLoadingModal from "../components/OCRLoadingModal";
import { useOCRMutation, isOCRSuccess } from "../hooks/useOCRMutation";
import { useAIPhotoStore } from "../stores/useAIPhotoStore";

const Container = styled(View)`
  flex: 1;
`;
const CameraContainer = styled(View)`
  flex: 1;
`;
const Camera = styled(CameraView)`
  flex: 1;
`;
const Overlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const GuideContainer = styled(View)`
  position: absolute;
  top: 80px;
  left: 0;
  right: 0;
  align-items: center;
  padding: 0 24px;
`;

const GuideTitle = styled(Text)`
  color: #ffffff;
  font-size: 20px;
  font-family: Paperlogy-Bold;
  text-align: center;
  text-shadow: 0px 2px 8px rgba(0, 0, 0, 0.6);
`;

const GuideSubtitle = styled(Text)`
  color: #ffffff;
  font-size: 14px;
  font-family: Paperlogy-Regular;
  text-align: center;
  margin-top: 8px;
  text-shadow: 0px 2px 8px rgba(0, 0, 0, 0.6);
  opacity: 0.9;
`;

/**
 * 카메라를 사용한 사진 촬영하기
 * OCR 처리를 위한 청구서/영수증 촬영 기능 제공
 */
export default function CameraCapture() {
  const cameraRef = useRef<CameraView>(null);
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const theme = useColors();
  const { t } = useTranslation();
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [showSlowMessage, setShowSlowMessage] = useState(false);
  const [showOCRFailureModal, setShowOCRFailureModal] = useState(false);

  // React Query OCR Mutation
  const ocrMutation = useOCRMutation();

  // 로딩 상태는 mutation에서 관리
  const isProcessing = ocrMutation.isPending;

  // 5초 후 느린 처리 메시지 표시
  useEffect(() => {
    let slowMessageTimer: NodeJS.Timeout;

    if (isProcessing) {
      setShowSlowMessage(false);
      slowMessageTimer = setTimeout(() => {
        setShowSlowMessage(true);
      }, 5000);
    } else {
      setShowSlowMessage(false);
    }

    return () => {
      if (slowMessageTimer) {
        clearTimeout(slowMessageTimer);
      }
    };
  }, [isProcessing]);

  /**
   * 뒤로가기
   */
  const handleBack = () => {
    // OCR 처리 중이면 취소
    if (isProcessing) {
      ocrMutation.reset(); // mutation 상태 리셋
    }
    navigation.goBack();
  };

  /**
   * 이미지를 OCR API로 처리하고 결과를 AddSubscription 화면으로 전달
   * @param imageUri 처리할 이미지 URI
   */
  const processImageWithOCR = async (imageUri: string) => {
    // AI 촬영 횟수 확인 (홈 진입 시점뿐 아니라 매 OCR 요청 전에 검사)
    if (!useAIPhotoStore.getState().hasRemainingCount) {
      Alert.alert(t("aiPhoto.noCountTitle"), t("aiPhoto.noCountMessage"), [
        { text: t("common.ok"), onPress: () => navigation.goBack() },
      ]);
      return;
    }

    try {
      const result = await ocrMutation.mutateAsync(imageUri);

      if (isOCRSuccess(result)) {
        const { serviceName, price, currency, category } = result.data;

        // OCR 성공 시점에 횟수 차감 (구독 저장 여부와 무관)
        await useAIPhotoStore.getState().decrementCount();

        // 성공 - AddSubscription 화면으로 이동 (AI 촬영 플래그 포함)
        navigation.navigate("AddSubscription", {
          serviceName: serviceName || "",
          price: price || 0,
          currency: currency || "KRW",
          category: category || "",
          parsedTexts: [],
          fromAICapture: true,
        });
      } else {
        // OCR 실패 처리
        handleOCRFailure();
      }
    } catch (error) {
      console.error("[CameraCapture] OCR 처리 중 예외 발생:", error);
      // React Query가 이미 에러를 처리했으므로 실패 모달 표시
      handleOCRFailure();
    }
  };

  /**
   * OCR 실패 처리
   */
  const handleOCRFailure = () => {
    // OCR 실패 모달 표시
    setShowOCRFailureModal(true);
  };

  /**
   * 직접 입력 버튼 클릭
   */
  const handleManualInput = () => {
    setShowOCRFailureModal(false);
    // 빈 폼으로 이동하여 직접 입력
    navigation.navigate("AddSubscription", {});
  };

  /**
   * 다시 시도 버튼 클릭
   */
  const handleRetry = () => {
    setShowOCRFailureModal(false);
    // 아무것도 하지 않고 카메라 화면 유지
  };

  /**
   * 전면/후면 카메라 전환
   */
  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  /**
   * 사진 촬영
   */
  const handleTakePicture = async () => {
    if (!cameraRef.current) {
      console.error("[CameraCapture] 카메라 참조가 없습니다");
      return;
    }

    try {
      const photo = await cameraRef.current.takePictureAsync();

      if (photo && photo.uri) {
        // OCR 처리
        await processImageWithOCR(photo.uri);
      }
    } catch (error) {
      console.error("[CameraCapture] 사진 촬영 실패:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    }
  };

  /**
   * 갤러리에서 이미지 선택
   */
  const handleSelectFromGallery = async () => {
    try {
      // 갤러리 권한 요청
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(t("common.error"), "갤러리 접근 권한이 필요합니다.");
        return;
      }

      // 이미지 선택
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], // MediaTypeOptions.Images 대신 배열 사용
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImage = result.assets[0];

        // OCR 처리
        await processImageWithOCR(selectedImage.uri);
      }
    } catch (error) {
      console.error("[CameraCapture] 갤러리 이미지 선택 실패:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    }
  };

  // 권한 로딩 중
  if (!permission) {
    return <PermissionScreen type="loading" />;
  }

  // 권한 거부됨
  if (!permission.granted) {
    return (
      <PermissionScreen type="denied" onRequestPermission={requestPermission} />
    );
  }

  return (
    <Container>
      <CameraContainer>
        <Camera ref={cameraRef} facing={facing} />
        <Overlay>
          <GuideContainer>
            <GuideTitle>{t("addSubscription.cameraGuideTitle")}</GuideTitle>
            <GuideSubtitle>
              {t("addSubscription.cameraGuideSubtitle")}
            </GuideSubtitle>
          </GuideContainer>
          <CameraControl
            onToggleCamera={toggleCameraFacing}
            onBack={handleBack}
            onCapture={handleTakePicture}
            onGallery={handleSelectFromGallery}
          />
        </Overlay>
      </CameraContainer>

      {/* OCR 처리 중 로딩 모달 */}
      <OCRLoadingModal
        visible={isProcessing}
        title={t("addSubscription.ocrScanning")}
        subtitle={showSlowMessage ? t("common.loading") : undefined}
      />

      {/* OCR 실패 모달 */}
      <OCRFailureModal
        visible={showOCRFailureModal}
        title={t("addSubscription.ocrFailure")}
        message={t("addSubscription.ocrFailureMessage")}
        primaryButtonText={t("addSubscription.ocrFailureManualInput")}
        secondaryButtonText={t("addSubscription.ocrFailureRetry")}
        onPrimaryPress={handleManualInput}
        onSecondaryPress={handleRetry}
      />
    </Container>
  );
}
