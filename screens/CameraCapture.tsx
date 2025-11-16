import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import PermissionScreen from "../components/camera-capture/PermissionScreen";
import styled from "styled-components";
import { View, Text, ActivityIndicator, Alert } from "react-native";
import CameraControl from "../components/camera-capture/CameraControl";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import * as ImagePicker from "expo-image-picker";
import ocrService from "../services/ocrService";
import subscriptionParser from "../services/subscriptionParser";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";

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

const LoadingOverlay = styled(View)<{ bgColor: string }>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: ${(props) => props.bgColor};
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const LoadingContent = styled(View)`
  align-items: center;
  padding: 32px;
`;

const LoadingText = styled(Text)<{ color: string }>`
  color: ${(props) => props.color};
  font-size: 16px;
  font-family: Paperlogy-Medium;
  margin-top: 16px;
  text-align: center;
`;

const LoadingSubText = styled(Text)<{ color: string }>`
  color: ${(props) => props.color};
  font-size: 14px;
  font-family: Paperlogy-Regular;
  margin-top: 8px;
  text-align: center;
  opacity: 0.7;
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
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSlowMessage, setShowSlowMessage] = useState(false);
  const [ocrFailureCount, setOcrFailureCount] = useState(0);

  /**
   * 뒤로가기
   */
  const handleBack = () => {
    // OCR 처리 중이면 취소
    if (isProcessing) {
      setIsProcessing(false);
      setShowSlowMessage(false);
    }
    navigation.goBack();
  };

  /**
   * 이미지를 OCR 처리하고 결과를 AddSubscription 화면으로 전달
   * @param imageUri 처리할 이미지 URI
   */
  const processImageWithOCR = async (imageUri: string) => {
    setIsProcessing(true);
    setShowSlowMessage(false);

    // 5초 후 추가 메시지 표시
    const slowMessageTimer = setTimeout(() => {
      setShowSlowMessage(true);
    }, 5000);

    try {
      // OCR 텍스트 추출
      const ocrResult = await ocrService.recognizeText(imageUri);

      clearTimeout(slowMessageTimer);

      if (ocrResult.success) {
        // 텍스트 파싱
        const parsed = subscriptionParser.parse(ocrResult.text);

        // OCR 텍스트를 개별 라인으로 분리 (빈 라인 제거, 공백 정리)
        const parsedTexts = ocrResult.text
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0);

        // 성공 - AddSubscription 화면으로 이동
        navigation.navigate("AddSubscription", {
          serviceName: parsed.serviceName,
          price: parsed.price,
          currency: parsed.currency,
          parsedTexts: parsedTexts,
        });

        // 실패 카운트 초기화
        setOcrFailureCount(0);
      } else {
        // OCR 실패 처리
        handleOCRFailure(ocrResult.error?.message);
      }
    } catch (error) {
      clearTimeout(slowMessageTimer);
      console.error("[CameraCapture] OCR 처리 중 예외 발생:", error);

      // 예외 발생 시 실패 처리
      handleOCRFailure("오류가 발생했습니다. 다시 시도해주세요");
    } finally {
      setIsProcessing(false);
      setShowSlowMessage(false);
    }
  };

  /**
   * OCR 실패 처리
   * @param errorMessage 에러 메시지
   */
  const handleOCRFailure = (errorMessage?: string) => {
    const newFailureCount = ocrFailureCount + 1;
    setOcrFailureCount(newFailureCount);

    // 연속 3회 실패 시 확인 다이얼로그 표시
    if (newFailureCount >= 3) {
      Alert.alert(
        t("addSubscription.ocrFailure"),
        t("addSubscription.manualButton"),
        [
          {
            text: t("common.cancel"),
            style: "cancel",
            onPress: () => {
              // 실패 카운트 초기화
              setOcrFailureCount(0);
            },
          },
          {
            text: t("common.ok"),
            onPress: () => {
              // 빈 폼으로 이동
              navigation.navigate("AddSubscription", {});
              setOcrFailureCount(0);
            },
          },
        ]
      );
    } else {
      // 토스트 메시지 표시 (Alert로 대체)
      Alert.alert(
        t("common.error"),
        errorMessage || t("addSubscription.ocrFailure"),
        [
          {
            text: t("common.ok"),
            onPress: () => {
              // 빈 폼으로 이동
              navigation.navigate("AddSubscription", {});
            },
          },
        ]
      );
    }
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
      console.log("[CameraCapture] 사진 촬영 시작");
      const photo = await cameraRef.current.takePictureAsync();

      if (photo && photo.uri) {
        console.log("[CameraCapture] 사진 촬영 완료:", photo.uri);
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
  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const imageUri = result.assets[0].uri;
        console.log("[CameraCapture] 선택한 이미지:", imageUri);

        // OCR 처리
        await processImageWithOCR(imageUri);
      }
    } catch (error) {
      console.error("[CameraCapture] 이미지 선택 실패:", error);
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
            onPickImage={handlePickImage}
          />
        </Overlay>
      </CameraContainer>

      {/* OCR 처리 중 로딩 오버레이 */}
      {isProcessing && (
        <LoadingOverlay bgColor={`${theme.bg}E6`}>
          <LoadingContent>
            <ActivityIndicator size="large" color={theme.primary} />
            <LoadingText color={theme.text}>
              {t("addSubscription.ocrScanning")}
            </LoadingText>
            {showSlowMessage && (
              <LoadingSubText color={theme.text}>
                {t("common.loading")}
              </LoadingSubText>
            )}
          </LoadingContent>
        </LoadingOverlay>
      )}
    </Container>
  );
}
