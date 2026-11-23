/**
 * ExpenseDashboard 컴포넌트
 *
 * 총 구독 비용을 다양한 통화와 청구 주기로 표시하는 대시보드
 *
 * 기능:
 * - USD, KRW, JPY 통화 모드 전환
 * - 월간/연간 청구 주기 토글
 * - 실시간 환율 변환
 * - 애니메이션 트랜지션
 * - 로딩 및 에러 상태 처리
 * - 네트워크 연결 상태 확인
 *
 * @requirements 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 5.1, 5.2
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Animated,
} from "react-native";
import * as Network from "expo-network";
import styled from "styled-components";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CloudOff } from "lucide-react-native";
import { _spacing, _borderRadius, clampedSize } from "../../utils/responsive";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { useLocalization } from "../../context/LocalizationProvider";
import { Subscription } from "../../types/Subscription";
import { CurrencyMode, BillingCycle, STORAGE_KEYS } from "../../types/Currency";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import {
  formatCurrency,
  convertCurrency,
  convertToUSD,
} from "../../utils/currencyFormatter";

// ============================================================================
// 화면 크기 및 반응형 상수
// ============================================================================

const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _dashboardMargin = _spacing * 1.33; // 16px → 반응형
const _dashboardPadding = _spacing * 1.33; // 16px → 반응형
const _amountFontSize = clampedSize(WIDTH * 0.08, 24, 36); // 32px → 반응형 (최소 24px, 최대 36px)

// ============================================================================
// Styled Components
// ============================================================================

const DashboardContainer = styled(View)`
  margin: ${_dashboardMargin}px;
  padding: ${_dashboardPadding}px;
  border-radius: ${_borderRadius}px;
`;

const HeaderRow = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  gap: 8px;
`;

const CurrencyButtonGroup = styled(View)`
  flex-direction: row;
  gap: 6px;
  flex-shrink: 0;
`;

const CurrencyButton = styled(TouchableOpacity)<{
  isSelected: boolean;
  backgroundColor: string;
  borderColor: string;
}>`
  padding: 8px 12px;
  border-radius: 8px;
  background-color: ${(props) =>
    props.isSelected ? props.backgroundColor : "transparent"};
  border-width: 1px;
  border-color: ${(props) => props.borderColor};
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
  align-items: center;
`;

const CurrencyButtonText = styled(Text)<{
  isSelected: boolean;
  textColor: string;
  selectedColor: string;
}>`
  font-family: "Paperlogy-SemiBold";
  font-size: 13px;
  color: ${(props) =>
    props.isSelected ? props.selectedColor : props.textColor};
`;

const CycleToggleContainer = styled(View)`
  flex-direction: row;
  border-radius: 8px;
  padding: 4px;
  flex-shrink: 0;
`;

const CycleToggleButton = styled(TouchableOpacity)<{
  isSelected: boolean;
  backgroundColor: string;
}>`
  padding: 6px 10px;
  border-radius: 6px;
  background-color: ${(props) =>
    props.isSelected ? props.backgroundColor : "transparent"};
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
  align-items: center;
`;

const CycleToggleText = styled(Text)<{
  isSelected: boolean;
  textColor: string;
  selectedColor: string;
}>`
  font-family: "Paperlogy-Medium";
  font-size: 13px;
  color: ${(props) =>
    props.isSelected ? props.selectedColor : props.textColor};
`;

const AmountContainer = styled(View)`
  align-items: center;
  padding: 8px 0;
`;

const AmountText = styled(Text)<{ textColor: string }>`
  font-family: "Paperlogy-Bold";
  font-size: ${_amountFontSize}px;
  color: ${(props) => props.textColor};
`;

const SubtitleText = styled(Text)<{ textColor: string }>`
  font-family: "Paperlogy-Regular";
  font-size: 14px;
  color: ${(props) => props.textColor};
  margin-top: 4px;
`;

const LoadingSkeleton = styled(View)`
  height: 32px;
  width: 150px;
  border-radius: 8px;
`;

const NetworkErrorContainer = styled(View)`
  align-items: center;
  padding: 16px;
  gap: 8px;
`;

const NetworkErrorText = styled(Text)<{ textColor: string }>`
  font-family: "Paperlogy-Medium";
  font-size: 14px;
  color: ${(props) => props.textColor};
  text-align: center;
`;

// ============================================================================
// Component Props
// ============================================================================

interface ExpenseDashboardProps {
  subscriptions: Subscription[];
}

// ============================================================================
// Main Component
// ============================================================================

export default function ExpenseDashboard({
  subscriptions,
}: ExpenseDashboardProps) {
  const theme = useColors();
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const { rates, loading: ratesLoading, error: ratesError } = useExchangeRate();

  // 네트워크 연결 상태 확인
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const checkNetwork = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();
        setIsConnected(networkState.isConnected ?? null);
      } catch {
        setIsConnected(null);
      }
    };
    checkNetwork();
  }, []);

  // 언어에 따른 기본 통화 결정
  const getDefaultCurrency = (): CurrencyMode => {
    switch (locale) {
      case "ko":
        return "KRW";
      case "ja":
        return "JPY";
      case "en":
      default:
        return "USD";
    }
  };

  // 상태 관리
  const [currencyMode, setCurrencyMode] =
    useState<CurrencyMode>(getDefaultCurrency());
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");

  // 페이드 애니메이션 값
  const fadeOpacity = useRef(new Animated.Value(1)).current;

  // ============================================================================
  // 사용자 설정 지속성 (Requirements: 6.1, 6.2, 6.3, 6.4, 6.5)
  // ============================================================================

  // 저장된 설정 로드
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const [savedCurrency, savedCycle] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.CURRENCY_PREFERENCE),
          AsyncStorage.getItem(STORAGE_KEYS.BILLING_CYCLE_PREFERENCE),
        ]);

        if (savedCurrency && ["USD", "KRW", "JPY"].includes(savedCurrency)) {
          setCurrencyMode(savedCurrency as CurrencyMode);
        } else {
          // 저장된 설정이 없으면 언어에 따른 기본 통화 사용
          setCurrencyMode(getDefaultCurrency());
        }

        if (savedCycle && ["monthly", "yearly"].includes(savedCycle)) {
          setBillingCycle(savedCycle as BillingCycle);
        }
      } catch (error) {
        console.error("[ExpenseDashboard] Failed to load preferences:", error);
        // 기본값 사용 (언어 기반 통화, monthly)
        setCurrencyMode(getDefaultCurrency());
      }
    };

    loadPreferences();
  }, [locale]); // locale이 변경될 때마다 재실행

  // 통화 모드 변경 시 저장
  const handleCurrencyChange = async (newCurrency: CurrencyMode) => {
    // 페이드 애니메이션 효과
    Animated.sequence([
      Animated.timing(fadeOpacity, {
        toValue: 0.3,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    setCurrencyMode(newCurrency);

    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENCY_PREFERENCE, newCurrency);
    } catch (error) {
      console.error(
        "[ExpenseDashboard] Failed to save currency preference:",
        error,
      );
    }
  };

  // 청구 주기 변경 시 저장
  const handleBillingCycleChange = async (newCycle: BillingCycle) => {
    // 페이드 애니메이션 효과
    Animated.sequence([
      Animated.timing(fadeOpacity, {
        toValue: 0.3,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    setBillingCycle(newCycle);

    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.BILLING_CYCLE_PREFERENCE,
        newCycle,
      );
    } catch (error) {
      console.error(
        "[ExpenseDashboard] Failed to save billing cycle preference:",
        error,
      );
    }
  };

  // ============================================================================
  // 총액 계산 로직 (Requirements: 2.2, 5.1, 5.3)
  // ============================================================================

  const totalAmount = useMemo(() => {
    // 유효한 가격만 필터링 (Requirements: 5.3)
    const validSubscriptions = subscriptions.filter(
      (sub) =>
        sub.price !== undefined &&
        sub.price !== null &&
        typeof sub.price === "number" &&
        sub.price >= 0,
    );

    // 빈 구독 목록 처리 (Requirements: 5.1)
    if (validSubscriptions.length === 0) {
      return 0;
    }

    // 환율이 없으면 계산 불가 (fallback rates 사용)
    if (!rates) {
      return 0;
    }

    // USD 기준 월간 총액 계산
    const monthlyTotalUSD = validSubscriptions.reduce((sum, sub) => {
      // 각 구독의 통화를 USD로 변환
      const priceInUSD = convertToUSD(sub.price, sub.currency || "USD", rates);

      return sum + priceInUSD;
    }, 0);

    // 청구 주기에 따라 계산 (Requirements: 2.2, 2.3)
    const cycleMultiplier = billingCycle === "yearly" ? 12 : 1;
    const totalUSD = monthlyTotalUSD * cycleMultiplier;

    // 선택된 통화로 변환 (Requirements: 1.3, 1.4, 1.5)
    return convertCurrency(totalUSD, currencyMode, rates);
  }, [subscriptions, billingCycle, currencyMode, rates]);

  // ============================================================================
  // 렌더링
  // ============================================================================

  // 네트워크 연결이 없는 경우
  if (isConnected === false) {
    return (
      <DashboardContainer
        style={{
          backgroundColor: theme.surface,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <NetworkErrorContainer>
          <CloudOff size={32} color={theme.textSecondary} />
          <NetworkErrorText textColor={theme.textSecondary}>
            {t("expenseDashboard.networkRequired")}
          </NetworkErrorText>
        </NetworkErrorContainer>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer
      style={{
        backgroundColor: theme.surface,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      {/* 헤더: 통화 선택 + 청구 주기 토글 */}
      <HeaderRow>
        {/* 통화 선택 버튼 (Requirements: 1.3, 1.4, 1.5) */}
        <CurrencyButtonGroup>
          {(["USD", "KRW", "JPY"] as CurrencyMode[]).map((currency) => (
            <CurrencyButton
              key={currency}
              isSelected={currencyMode === currency}
              backgroundColor={theme.primary}
              borderColor={theme.border}
              onPress={() => handleCurrencyChange(currency)}
              accessibilityLabel={t("expenseDashboard.selectCurrency", {
                currency,
              })}
              accessibilityRole="button"
            >
              <CurrencyButtonText
                isSelected={currencyMode === currency}
                textColor={theme.textSecondary}
                selectedColor={theme.primaryFg}
              >
                {currency}
              </CurrencyButtonText>
            </CurrencyButton>
          ))}
        </CurrencyButtonGroup>

        {/* 청구 주기 토글 (Requirements: 2.1, 2.2, 2.3) */}
        <CycleToggleContainer style={{ backgroundColor: theme.border }}>
          <CycleToggleButton
            isSelected={billingCycle === "monthly"}
            backgroundColor={theme.bg}
            onPress={() => handleBillingCycleChange("monthly")}
            accessibilityLabel={t("expenseDashboard.viewMonthly")}
            accessibilityRole="button"
          >
            <CycleToggleText
              isSelected={billingCycle === "monthly"}
              textColor={theme.textSecondary}
              selectedColor={theme.text}
            >
              {t("expenseDashboard.monthly")}
            </CycleToggleText>
          </CycleToggleButton>
          <CycleToggleButton
            isSelected={billingCycle === "yearly"}
            backgroundColor={theme.bg}
            onPress={() => handleBillingCycleChange("yearly")}
            accessibilityLabel={t("expenseDashboard.viewYearly")}
            accessibilityRole="button"
          >
            <CycleToggleText
              isSelected={billingCycle === "yearly"}
              textColor={theme.textSecondary}
              selectedColor={theme.text}
            >
              {t("expenseDashboard.yearly")}
            </CycleToggleText>
          </CycleToggleButton>
        </CycleToggleContainer>
      </HeaderRow>

      {/* 총액 표시 (Requirements: 3.2, 3.4) */}
      <AmountContainer>
        {ratesLoading ? (
          // 로딩 스켈레톤 (Requirements: 5.2)
          <LoadingSkeleton style={{ backgroundColor: theme.border }} />
        ) : (
          <Animated.View style={{ opacity: fadeOpacity }}>
            <AmountText
              textColor={theme.text}
              accessibilityLabel={t("expenseDashboard.totalExpense", {
                amount: formatCurrency(totalAmount, currencyMode),
              })}
            >
              {formatCurrency(totalAmount, currencyMode)}
            </AmountText>
          </Animated.View>
        )}
        <SubtitleText textColor={theme.textSecondary}>
          {billingCycle === "monthly"
            ? t("expenseDashboard.monthlyTotal")
            : t("expenseDashboard.yearlyTotal")}
        </SubtitleText>
        {ratesError && (
          <SubtitleText textColor={theme.warning}>
            {t("expenseDashboard.usingFallbackRates")}
          </SubtitleText>
        )}
      </AmountContainer>
    </DashboardContainer>
  );
}
