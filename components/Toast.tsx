import React, { useEffect, useRef } from "react";
import { Animated, Text, View, Dimensions } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../context/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { _spacing, _borderRadius } from "../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _toastHorizontalMargin = _spacing * 1.33; // 16px → 반응형
const _toastBorderRadius = _borderRadius * 0.75; // 12px → 반응형
const _toastPadding = _spacing * 1.33; // 16px → 반응형
const _iconMarginRight = _spacing; // 12px → 반응형

/**
 * Toast 타입 정의
 */
export type ToastType = "success" | "error" | "info" | "warning";

/**
 * Toast Props 인터페이스
 */
interface ToastProps {
  message: string;
  type: ToastType;
  visible: boolean;
  onHide: () => void;
  duration?: number;
}

/**
 * Styled Components
 */
const ToastContainer = styled(Animated.View)`
  position: absolute;
  left: ${_toastHorizontalMargin}px;
  right: ${_toastHorizontalMargin}px;
  border-radius: ${_toastBorderRadius}px;
  padding: ${_toastPadding}px;
  flex-direction: row;
  align-items: center;
`;

const IconContainer = styled(View)`
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  margin-right: ${_iconMarginRight}px;
`;

const MessageText = styled(Text)`
  flex: 1;
  font-size: 14px;
  font-family: "Paperlogy-Medium";
  line-height: 20px;
`;

/**
 * Toast 컴포넌트
 * 성공/오류 메시지를 표시하는 공통 컴포넌트
 *
 * Requirements: 2.6, 3.3, 10.5
 */
export default function Toast({
  message,
  type,
  visible,
  onHide,
  duration = 3000,
}: ToastProps) {
  const theme = useColors();
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-100)).current;

  // Toast 스타일 설정
  const getToastStyle = () => {
    switch (type) {
      case "success":
        return {
          backgroundColor: "#10B981",
          iconName: "checkmark-circle" as keyof typeof Ionicons.glyphMap,
          iconColor: "#FFFFFF",
        };
      case "error":
        return {
          backgroundColor: "#EF4444",
          iconName: "close-circle" as keyof typeof Ionicons.glyphMap,
          iconColor: "#FFFFFF",
        };
      case "warning":
        return {
          backgroundColor: "#F59E0B",
          iconName: "warning" as keyof typeof Ionicons.glyphMap,
          iconColor: "#FFFFFF",
        };
      case "info":
        return {
          backgroundColor: theme.primary,
          iconName: "information-circle" as keyof typeof Ionicons.glyphMap,
          iconColor: "#FFFFFF",
        };
    }
  };

  const toastStyle = getToastStyle();

  useEffect(() => {
    if (visible) {
      // Toast 표시 애니메이션
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // 자동 숨김 타이머
      const timer = setTimeout(() => {
        hideToast();
      }, duration);

      return () => clearTimeout(timer);
    } else {
      // Toast 숨김 애니메이션
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onHide();
    });
  };

  if (!visible) {
    return null;
  }

  return (
    <ToastContainer
      style={{
        top: insets.top + 16,
        opacity: fadeAnim,
        transform: [{ translateY }],
        backgroundColor: toastStyle.backgroundColor,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
      }}
    >
      <IconContainer>
        <Ionicons
          name={toastStyle.iconName}
          size={24}
          color={toastStyle.iconColor}
        />
      </IconContainer>
      <MessageText style={{ color: "#FFFFFF" }}>{message}</MessageText>
    </ToastContainer>
  );
}
