import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import styled from "styled-components";
import { View, FlatList, Alert } from "react-native";
import { useCallback, useState, useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../context/ThemeProvider";
import { useAuth } from "../context/AuthProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useSubscriptions } from "../hooks/useSubscriptions";
import EmptyState from "../components/EmptyState";
import Header from "../components/home/Header";
import LoadingView from "../components/home/LoadingView";
import ErrorView from "../components/home/ErrorView";
import SubscriptionCard from "../components/home/SubscriptionCard";
import FloatingActionButton from "../components/home/FloatingActionButton";
import AddMethodBottomSheet from "../components/home/AddMethodBottomSheet";
import AgreementModal from "../components/AgreementModal";
import AdBanner from "../components/AdBanner";
import {
  checkUserAgreement,
  recordUserAgreement,
} from "../services/agreementService";
import { useTranslation } from "../hooks/useTranslation";

const Container = styled(View)`
  flex: 1;
`;

const SubscriptionList = styled(FlatList)`
  flex: 1;
  padding: 20px 16px;
` as unknown as typeof FlatList;

const BlockingOverlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  z-index: 999;
`;

export default function Home() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useTranslation();

  const {
    subscriptions,
    loading,
    refreshing,
    error,
    loadSubscriptions,
    handleRefresh,
    handleDeleteSubscription,
  } = useSubscriptions();

  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [agreementLoading, setAgreementLoading] = useState(false);
  const [checkingAgreement, setCheckingAgreement] = useState(true);
  const [showAddMethodSheet, setShowAddMethodSheet] = useState(false);

  const handleFABPress = () => {
    if (!showAgreementModal) {
      setShowAddMethodSheet(true);
    }
  };

  const handleSelectBulkImport = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("PrivacyIntro");
  };

  const handleSelectCamera = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("CameraCapture");
  };

  const handleSelectManual = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("AddSubscription", {});
  };

  // 약관 동의 여부 확인
  useEffect(() => {
    const checkAgreement = async () => {
      if (!user) {
        setCheckingAgreement(false);
        return;
      }

      try {
        const result = await checkUserAgreement(user.id);
        if (result.success && !result.hasAgreed) {
          setShowAgreementModal(true);
        }
      } catch (error) {
        console.error("[Home] 약관 동의 확인 오류:", error);
      } finally {
        setCheckingAgreement(false);
      }
    };

    checkAgreement();
  }, [user]);

  // 약관 동의 처리
  const handleAgree = async () => {
    if (!user) return;

    setAgreementLoading(true);
    try {
      const result = await recordUserAgreement(user.id);
      if (result.success) {
        setShowAgreementModal(false);
        Alert.alert(t("common.success"), t("auth.loginScreen.welcome"));
      } else {
        Alert.alert(t("common.error"), result.error || t("errors.generic"));
      }
    } catch (error) {
      console.error("[Home] 약관 동의 처리 오류:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    } finally {
      setAgreementLoading(false);
    }
  };

  // 화면이 포커스될 때마다 구독 목록 새로고침
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions])
  );

  // 구독 카드 렌더링
  const renderSubscriptionItem = ({ item }: { item: Subscription }) => {
    return (
      <SubscriptionCard
        subscription={item}
        onPress={() => {
          navigation.navigate("SubscriptionDetail", {
            subscriptionId: item.id,
          });
        }}
        onDelete={() => handleDeleteSubscription(item)}
      />
    );
  };

  // 약관 동의 확인 중
  if (checkingAgreement) {
    return <LoadingView backgroundColor={theme.bg} />;
  }

  // 로딩 상태
  if (loading) {
    return <LoadingView backgroundColor={theme.bg} />;
  }

  // 오류 상태
  if (error) {
    return (
      <ErrorView
        backgroundColor={theme.bg}
        textColor={theme.text}
        errorMessage={error}
        onRetry={() => loadSubscriptions(false)}
      />
    );
  }

  // 빈 상태
  if (subscriptions.length === 0) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header />
        <AdBanner />
        <EmptyState
          type="no-subscriptions"
          onChooseAddSubscription={
            showAgreementModal ? undefined : handleFABPress
          }
        />

        {/* 약관 미동의 시 화면 차단 오버레이 */}
        {showAgreementModal && <BlockingOverlay />}

        {/* 약관 동의 모달 */}
        <AgreementModal
          visible={showAgreementModal}
          onAgree={handleAgree}
          onViewTerms={() => navigation.navigate("TermsOfService")}
          onViewPrivacy={() => navigation.navigate("PrivacyPolicy")}
          loading={agreementLoading}
        />

        {/* 구독 추가 방법 선택 바텀 시트 */}
        <AddMethodBottomSheet
          visible={showAddMethodSheet}
          onClose={() => setShowAddMethodSheet(false)}
          onSelectBulkImport={handleSelectBulkImport}
          onSelectCamera={handleSelectCamera}
          onSelectManual={handleSelectManual}
        />
      </Container>
    );
  }

  // 구독 목록
  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header />
      <AdBanner />
      <SubscriptionList
        data={subscriptions}
        renderItem={renderSubscriptionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!showAgreementModal}
      />
      <FloatingActionButton
        onPress={handleFABPress}
        bottom={20 + insets.bottom}
      />

      {/* 약관 미동의 시 화면 차단 오버레이 */}
      {showAgreementModal && <BlockingOverlay />}

      {/* 약관 동의 모달 */}
      <AgreementModal
        visible={showAgreementModal}
        onAgree={handleAgree}
        onViewTerms={() => navigation.navigate("TermsOfService")}
        onViewPrivacy={() => navigation.navigate("PrivacyPolicy")}
        loading={agreementLoading}
      />

      {/* 구독 추가 방법 선택 바텀 시트 */}
      <AddMethodBottomSheet
        visible={showAddMethodSheet}
        onClose={() => setShowAddMethodSheet(false)}
        onSelectBulkImport={handleSelectBulkImport}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
      />
    </Container>
  );
}
