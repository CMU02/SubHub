/**
 * 반응형 디자인 유틸리티 모듈
 * 다양한 화면 크기에서 일관된 UI를 제공하기 위한 계산 함수들
 *
 * @module utils/responsive
 */

import { Dimensions } from "react-native";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// ============================================
// 기본 레이아웃 상수 (Layout Constants)
// ============================================

/**
 * 최소 터치 타겟 크기 (접근성 기준)
 * iOS Human Interface Guidelines 및 Android Material Design 권장 값
 */
export const _minTouchTarget = 44;

/**
 * 기본 간격 단위 (Base Spacing Unit)
 * 모든 padding, margin, gap 계산의 기준
 */
export const _spacing = 12;

/**
 * 기본 border radius
 * 카드, 버튼, 입력 필드 등의 모서리 둥글기 기준
 */
export const _borderRadius = 16;

// ============================================
// 반응형 계산 함수 (Responsive Calculation Functions)
// ============================================

/**
 * 안전한 크기 값 반환 (NaN/Infinity 방어)
 * 계산 결과가 유효하지 않은 경우 fallback 값을 반환
 *
 * @param value - 검증할 값
 * @param fallback - 유효하지 않은 경우 반환할 기본값
 * @returns 유효한 숫자 값 또는 fallback
 *
 * @example
 * safeSize(NaN, 44) // 44
 * safeSize(Infinity, 44) // 44
 * safeSize(100, 44) // 100
 */
export const safeSize = (value: number, fallback: number): number => {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return value;
};

/**
 * 최소/최대 제한이 있는 크기 계산
 * 값을 min과 max 사이로 제한 (clamp)
 *
 * @param value - 제한할 값
 * @param min - 최소값
 * @param max - 최대값
 * @returns min과 max 사이로 제한된 값
 *
 * @example
 * clampedSize(50, 44, 72) // 50
 * clampedSize(30, 44, 72) // 44 (최소값 적용)
 * clampedSize(100, 44, 72) // 72 (최대값 적용)
 */
export const clampedSize = (
  value: number,
  min: number,
  max: number
): number => {
  // NaN/Infinity 방어
  const safeValue = safeSize(value, min);
  return Math.max(min, Math.min(max, safeValue));
};

/**
 * 화면 너비 기반 반응형 크기 계산
 * 화면 너비의 백분율로 크기를 계산
 *
 * @param percentage - 화면 너비 대비 비율 (0~1)
 * @param screenWidth - 화면 너비 (기본값: 현재 디바이스 너비)
 * @returns 계산된 너비 값
 *
 * @example
 * responsiveWidth(0.85) // 화면 너비의 85%
 * responsiveWidth(0.16) // 화면 너비의 16%
 */
export const responsiveWidth = (
  percentage: number,
  screenWidth: number = WIDTH
): number => {
  const result = screenWidth * percentage;
  return safeSize(result, _minTouchTarget);
};

/**
 * 화면 높이 기반 반응형 크기 계산
 * 화면 높이의 백분율로 크기를 계산
 *
 * @param percentage - 화면 높이 대비 비율 (0~1)
 * @param screenHeight - 화면 높이 (기본값: 현재 디바이스 높이)
 * @returns 계산된 높이 값
 *
 * @example
 * responsiveHeight(0.6) // 화면 높이의 60%
 * responsiveHeight(0.12) // 화면 높이의 12%
 */
export const responsiveHeight = (
  percentage: number,
  screenHeight: number = HEIGHT
): number => {
  const result = screenHeight * percentage;
  return safeSize(result, _minTouchTarget);
};

// ============================================
// 현재 화면 크기 내보내기
// ============================================

/**
 * 현재 디바이스 화면 너비
 */
export const SCREEN_WIDTH = WIDTH;

/**
 * 현재 디바이스 화면 높이
 */
export const SCREEN_HEIGHT = HEIGHT;
