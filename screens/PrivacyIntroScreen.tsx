import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "../hooks/useTranslation";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { useToast } from "../context/ToastProvider";
import bulkOCRService, { BulkOCRProgress } from "../services/bulkOCRService";
import { useFocusEffect } from "@react-navigation/native";
import { BackHandler } from "react-native";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const Header = styled(View)`
  padding: 16px;
  flex-direction: row;
  align-items: center;
`;

const BackButton = styled(TouchableOpacity)`
  padding: 8px;
  margin-right: 8px;
`;

const Content = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
  padding: 24px;
`;

const IconContainer = styled(View)`
  margin-bottom: 32px;
`;

const Title = styled(Text)`
  font-size: 28px;
  font-family: "Paperlogy-Bold";
  text-align: center;
  margin-bottom: 16px;
`;

const Subtitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Regular";
  text-align: center;
  line-height: 24px;
`;

const ButtonContainer = styled(View)`
  padding: 24px;
`;

const ActionButton = styled(TouchableOpacity)`
  padding: 18px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;

const ButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

const LoadingOverlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  justify-content: center;
  align-items: center;
`;

const LoadingContent = styled(View)`
  background-color: white;
  padding: 24px;
  border-radius: 16px;
  align-items: center;
  min-width: 200px;
`;

const LoadingText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
  margin-top: 16px;
  text-align: center;
`;

const ProgressText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  margin-top: 8px;
  text-align: center;
`;

interface PrivacyIntroScreenProps {
  navigation: NativeStackNavigationProp<MainStackList, "PrivacyIntro">;
}

export default function PrivacyIntroScreen({
  navigation,
}: PrivacyIntroScreenProps) {
  const theme = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { showToast } = useToast();

  // 페이드 인 애니메이션을 위한 Animated Value
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  // 컴포넌트 마운트 시 아이콘 페이드 인 애니메이션
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  // Android 하드웨어 뒤로가기 버튼 처리
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (isLoading) {
          Alert.alert(t("common.confirm"), t("bulkImport.cancelConfirm"), [
            {
              text: t("common.cancel"),
              style: "cancel",
            },
            {
              text: t("common.ok"),
              onPress: () => {
                // 임시 데이터 삭제 (메모리 해제)
                setIsLoading(false);
                setProgress(null);
                navigation.goBack();
              },
            },
          ]);
          return true; // 이벤트 처리됨
        }
        return false; // 기본 동작 수행
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress
      );

      return () => subscription.remove();
    }, [isLoading, navigation, t])
  );

  // 뒤로가기 버튼 핸들러
  const handleBack = () => {
    // 로딩 중이면 취소 확인
    if (isLoading) {
      Alert.alert(t("common.confirm"), t("bulkImport.cancelConfirm"), [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("common.ok"),
          onPress: () => {
            // 임시 데이터 삭제 (메모리 해제)
            setIsLoading(false);
            setProgress(null);
            navigation.goBack();
          },
        },
      ]);
    } else {
      navigation.goBack();
    }
  };

  // 권한 거부 시 설정 앱으로 이동하는 다이얼로그 표시
  const showPermissionDeniedDialog = () => {
    Alert.alert(
      t("permissions.galleryTitle"),
      t("permissions.galleryMessage"),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("permissions.openSettings"),
          onPress: () => {
            // iOS와 Android에서 설정 앱 열기
            if (Platform.OS === "ios") {
              Linking.openURL("app-settings:");
            } else {
              Linking.openSettings();
            }
          },
        },
      ]
    );
  };

  // 이미지 선택 핸들러
  const handleSelectImages = async () => {
    try {
      // 갤러리 권한 요청
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        showPermissionDeniedDialog();
        return;
      }

      // 다중 이미지 선택
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images" as ImagePicker.MediaType,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (result.canceled) {
        return;
      }

      // 선택된 이미지 URI 배열
      const selectedUris = result.assets.map((asset) => asset.uri);

      // 최대 10장 제한
      if (selectedUris.length > 10) {
        showToast(t("bulkImport.maxImagesExceeded"), "error");
        return;
      }

      // 배치 OCR 처리 시작
      setIsLoading(true);
      setProgress({ current: 0, total: selectedUris.length });

      try {
        const ocrResult = await bulkOCRService.processImages(
          selectedUris,
          (progressUpdate: BulkOCRProgress) => {
            setProgress({
              current: progressUpdate.current,
              total: progressUpdate.total,
            });
          }
        );

        setIsLoading(false);

        // 부분 실패 처리
        if (ocrResult.failedCount > 0 && ocrResult.results.length > 0) {
          // 일부 성공, 일부 실패
          showToast(t("bulkImport.partialProcessingFailed"), "warning");
        }

        // 결과가 있으면 리뷰 화면으로 이동
        if (ocrResult.results.length > 0) {
          navigation.navigate("BulkReview", {
            subscriptions: ocrResult.results,
          });
        } else {
          // 모든 이미지 처리 실패
          showToast(t("bulkImport.emptyState"), "error");
        }
      } catch (error) {
        console.error("Error processing images:", error);
        setIsLoading(false);

        // 에러 타입에 따른 처리
        if (error instanceof Error) {
          const errorMessage = error.message.toLowerCase();

          // 네트워크 오류
          if (
            errorMessage.includes("network") ||
            errorMessage.includes("connection") ||
            errorMessage.includes("timeout")
          ) {
            showToast(t("errors.network"), "error");
            return;
          }

          // 메모리 부족
          if (
            errorMessage.includes("memory") ||
            errorMessage.includes("out of memory")
          ) {
            showToast(t("bulkImport.memoryInsufficient"), "error");
            return;
          }
        }

        // 일반 오류
        showToast(t("errors.generic"), "error");
      }
    } catch (error) {
      console.error("Error selecting images:", error);
      setIsLoading(false);
      showToast(t("errors.generic"), "error");
    }
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      {/* 헤더 */}
      <Header style={{ paddingTop: insets.top }}>
        <BackButton
          onPress={handleBack}
          accessibilityLabel={t("common.back")}
          accessibilityHint="이전 화면으로 돌아갑니다"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </BackButton>
      </Header>

      {/* 메인 컨텐츠 */}
      <Content>
        {/* 자물쇠 아이콘 (페이드 인 애니메이션) */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <IconContainer>
            <Ionicons name="shield-checkmark" size={80} color={theme.primary} />
          </IconContainer>
        </Animated.View>

        {/* 타이틀 */}
        <Title style={{ color: theme.text }}>
          {t("bulkImport.privacyTitle")}
        </Title>

        {/* 서브타이틀 */}
        <Subtitle style={{ color: theme.textSecondary }}>
          {t("bulkImport.privacySubtitle")}
        </Subtitle>
      </Content>

      {/* 액션 버튼 */}
      <ButtonContainer style={{ paddingBottom: insets.bottom + 24 }}>
        <ActionButton
          style={{ backgroundColor: theme.primary }}
          onPress={handleSelectImages}
          accessibilityLabel={t("bulkImport.selectScreenshots")}
          accessibilityHint="여러 장의 스크린샷을 선택하여 구독 정보를 자동으로 추출합니다"
        >
          <ButtonText style={{ color: theme.primaryFg }}>
            {t("bulkImport.selectScreenshots")}
          </ButtonText>
        </ActionButton>
      </ButtonContainer>

      {/* 로딩 오버레이 */}
      {isLoading && (
        <LoadingOverlay>
          <LoadingContent>
            <ActivityIndicator size="large" color={theme.primary} />
            <LoadingText style={{ color: theme.text }}>
              {t("bulkImport.analyzing")}
            </LoadingText>
            {progress && (
              <ProgressText style={{ color: theme.textSecondary }}>
                {t("bulkImport.analyzingProgress", {
                  current: progress.current.toString(),
                  total: progress.total.toString(),
                })}
              </ProgressText>
            )}
          </LoadingContent>
        </LoadingOverlay>
      )}
    </Container>
  );
}
