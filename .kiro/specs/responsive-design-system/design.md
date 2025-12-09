# Design Document: Responsive Design System

## Overview

SubHub 앱에 반응형 디자인 시스템을 구현하여 다양한 화면 크기의 디바이스에서 일관된 사용자 경험을 제공합니다. React Native의 `Dimensions` API를 활용하여 고정된 픽셀 값을 동적 계산 값으로 대체합니다.

## Architecture

### 반응형 디자인 접근 방식

```
┌─────────────────────────────────────────────────────────────┐
│                    Dimensions API                            │
│         Dimensions.get("window") → { width, height }        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Layout Constants                            │
│  const { width: WIDTH, height: HEIGHT } = Dimensions.get()  │
│  const _spacing = 12;                                        │
│  const _cardWidth = WIDTH * 0.85;                           │
│  const _borderRadius = 16;                                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Styled Components                           │
│  const Card = styled(View)`                                  │
│    width: ${_cardWidth}px;                                   │
│    padding: ${_spacing * 2}px;                              │
│  `;                                                          │
└─────────────────────────────────────────────────────────────┘
```

### 파일 구조

```
/
├── screens/                    # 반응형 리팩토링 대상
│   ├── Home.tsx
│   ├── AddSubscription.tsx
│   ├── SubscriptionDetail.tsx
│   ├── BulkReviewScreen.tsx
│   ├── CameraCapture.tsx
│   ├── Settings.tsx
│   └── ...
├── components/                 # 반응형 리팩토링 대상
│   ├── home/
│   │   ├── SubscriptionCard.tsx
│   │   ├── ExpenseDashboard.tsx
│   │   ├── AddMethodBottomSheet.tsx
│   │   ├── FloatingActionButton.tsx
│   │   └── ...
│   ├── bulk-review/
│   └── ...
└── utils/
    └── responsive.ts           # (선택) 공통 반응형 유틸리티
```

## Components and Interfaces

### 반응형 상수 패턴

각 컴포넌트 파일에서 사용할 표준 패턴:

```typescript
import { Dimensions } from "react-native";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 레이아웃 상수 정의 (underscore prefix 사용)
const _spacing = 12; // 기본 간격 단위
const _borderRadius = 16; // 기본 border radius
const _cardWidth = WIDTH * 0.85; // 카드 너비 (화면의 85%)
const _cardHeight = HEIGHT * 0.6; // 카드 높이 (화면의 60%)
const _itemFullSize = _cardWidth + _spacing * 2;

// Styled Components에 적용
const Container = styled(View)`
  width: ${_cardWidth}px;
  height: ${_cardHeight}px;
  padding: ${_spacing * 2}px;
  border-radius: ${_borderRadius}px;
  gap: ${_spacing}px;
`;
```

### 주요 컴포넌트별 반응형 설계

#### 1. SubscriptionCard

| 속성                       | 현재 값 | 반응형 값                   |
| -------------------------- | ------- | --------------------------- |
| padding                    | 20px    | `_spacing * 1.5`px (18px)   |
| margin-bottom              | 16px    | `_spacing * 1.33`px         |
| border-radius              | 24px    | `_borderRadius * 1.5`px     |
| IconContainer width/height | 64px    | `WIDTH * 0.16`px            |
| DeleteButton width/height  | 32px    | `WIDTH * 0.08`px (min 32px) |

#### 2. ExpenseDashboard

| 속성                   | 현재 값  | 반응형 값                             |
| ---------------------- | -------- | ------------------------------------- |
| margin                 | 16px     | `_spacing * 1.33`px                   |
| padding                | 16px     | `_spacing * 1.33`px                   |
| border-radius          | 16px     | `_borderRadius`px                     |
| CurrencyButton padding | 8px 12px | `_spacing * 0.67`px `_spacing`px      |
| AmountText font-size   | 32px     | `WIDTH * 0.08`px (min 24px, max 36px) |

#### 3. FloatingActionButton

| 속성             | 현재 값 | 반응형 값                             |
| ---------------- | ------- | ------------------------------------- |
| FAB width/height | 64px    | `WIDTH * 0.16`px (min 56px, max 72px) |
| border-radius    | 32px    | `_fabSize / 2`px                      |
| right position   | 20px    | `_spacing * 1.67`px                   |

#### 4. AddMethodBottomSheet

| 속성                       | 현재 값 | 반응형 값                   |
| -------------------------- | ------- | --------------------------- |
| border-radius              | 24px    | `_borderRadius * 1.5`px     |
| padding                    | 24px    | `_spacing * 2`px            |
| HandleBar width            | 40px    | `WIDTH * 0.1`px             |
| IconContainer width/height | 48px    | `WIDTH * 0.12`px (min 44px) |

#### 5. AddSubscription Screen

| 속성                      | 현재 값   | 반응형 값                               |
| ------------------------- | --------- | --------------------------------------- |
| FormContainer padding     | 20px      | `_spacing * 1.67`px                     |
| SectionCard border-radius | 16px      | `_borderRadius`px                       |
| SectionCard padding       | 20px      | `_spacing * 1.67`px                     |
| InputContainer padding    | 14px 16px | `_spacing * 1.17`px `_spacing * 1.33`px |
| ColorButton width/height  | 56px      | `WIDTH * 0.14`px (min 44px)             |
| ModalContent max-height   | 500px     | `HEIGHT * 0.6`px                        |

## Data Models

이 기능은 새로운 데이터 모델을 추가하지 않습니다. 기존 스타일링 값만 반응형으로 변환합니다.

### 반응형 계산 공식

```typescript
// 너비 기반 계산
const responsiveWidth = (percentage: number) => WIDTH * percentage;

// 높이 기반 계산
const responsiveHeight = (percentage: number) => HEIGHT * percentage;

// 최소/최대 제한이 있는 계산
const clampedSize = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

// 예시: FAB 크기 (최소 56px, 최대 72px)
const _fabSize = clampedSize(WIDTH * 0.16, 56, 72);
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

Based on the prework analysis, the following testable properties have been identified:

### Property 1: Touch Target Minimum Size

_For any_ screen size (WIDTH, HEIGHT) and _for any_ touch target (button, touchable element), the computed dimensions SHALL be at least 44x44 points to ensure accessibility compliance.

**Validates: Requirements 4.1, 4.2**

**Rationale:** Touch targets that are too small cause usability issues, especially for users with motor impairments. This property ensures that regardless of how small the screen is, interactive elements remain usable.

**Test approach:** Generate random screen dimensions (from small phones to large tablets), calculate the responsive touch target sizes, and verify that width >= 44 and height >= 44.

### Property 2: Proportional Component Sizing

_For any_ screen size (WIDTH, HEIGHT) and _for any_ component with responsive sizing, the component's dimensions SHALL maintain a consistent ratio relative to the screen dimensions.

**Validates: Requirements 6.1, 6.3, 6.4**

**Rationale:** Components should scale proportionally to maintain visual consistency across devices. A card that takes 85% of screen width on one device should take 85% on all devices.

**Test approach:** Generate random screen dimensions, calculate component sizes using the responsive formulas, and verify that the ratio (component_size / screen_size) remains constant.

### Property 3: Modal Height Constraint

_For any_ screen size (WIDTH, HEIGHT) and _for any_ modal or bottom sheet component, the maximum height SHALL not exceed the specified percentage of screen height (e.g., 60% for modals, 80% for bottom sheets).

**Validates: Requirements 6.2**

**Rationale:** Modals that exceed screen height cause scrolling issues and poor UX. This property ensures modals are always contained within a reasonable portion of the screen.

**Test approach:** Generate random screen heights, calculate modal max-height using the responsive formula, and verify that modal_height <= HEIGHT \* max_percentage.

## Error Handling

### Dimension Edge Cases

1. **Very Small Screens**: When WIDTH or HEIGHT is unusually small (< 320px), use minimum fallback values to prevent UI elements from becoming unusable.

```typescript
const _minWidth = 320;
const _minHeight = 480;
const safeWidth = Math.max(WIDTH, _minWidth);
const safeHeight = Math.max(HEIGHT, _minHeight);
```

2. **Orientation Changes**: The current implementation uses static Dimensions values calculated at module load time. For orientation change support, consider using `useWindowDimensions` hook in the future.

3. **Invalid Calculations**: If a responsive calculation results in NaN or Infinity, fall back to a sensible default value.

```typescript
const safeSize = (value: number, fallback: number) =>
  Number.isFinite(value) ? value : fallback;
```

## Testing Strategy

### Dual Testing Approach

이 기능은 단위 테스트와 속성 기반 테스트를 모두 사용합니다.

#### Unit Tests

단위 테스트는 다음을 검증합니다:

- 반응형 계산 함수의 정확성
- 특정 화면 크기에서의 예상 출력 값
- Edge case 처리 (매우 작은/큰 화면)

#### Property-Based Tests

속성 기반 테스트 라이브러리: **fast-check** (TypeScript/JavaScript용 PBT 라이브러리)

```bash
npm install --save-dev fast-check
```

속성 기반 테스트는 다음을 검증합니다:

- 모든 화면 크기에서 터치 타겟 최소 크기 보장
- 모든 화면 크기에서 비례적 크기 조정 일관성
- 모든 화면 크기에서 모달 높이 제약 준수

각 속성 기반 테스트는 최소 100회 반복 실행됩니다.

### Test File Structure

```
__tests__/
└── responsive/
    ├── responsiveCalculations.test.ts    # 단위 테스트
    └── responsiveProperties.test.ts      # 속성 기반 테스트
```

### Property Test Annotations

각 속성 기반 테스트는 다음 형식의 주석으로 태그됩니다:

```typescript
// **Feature: responsive-design-system, Property 1: Touch Target Minimum Size**
```

## Implementation Notes

### 리팩토링 우선순위

1. **High Priority** (핵심 화면)

   - `screens/Home.tsx`
   - `components/home/SubscriptionCard.tsx`
   - `components/home/ExpenseDashboard.tsx`
   - `components/home/FloatingActionButton.tsx`

2. **Medium Priority** (자주 사용되는 컴포넌트)

   - `screens/AddSubscription.tsx`
   - `components/home/AddMethodBottomSheet.tsx`
   - `screens/SubscriptionDetail.tsx`

3. **Lower Priority** (기타 화면/컴포넌트)
   - `screens/BulkReviewScreen.tsx`
   - `screens/Settings.tsx`
   - `components/bulk-review/*`
   - 기타 컴포넌트

### 코드 변환 예시

**Before (하드코딩된 값):**

```typescript
const Card = styled(TouchableOpacity)`
  padding: 20px;
  margin-bottom: 16px;
  border-radius: 24px;
`;

const IconContainer = styled(View)`
  width: 64px;
  height: 64px;
  border-radius: 16px;
`;
```

**After (반응형 값):**

```typescript
import { Dimensions } from "react-native";

const { width: WIDTH } = Dimensions.get("window");

const _spacing = 12;
const _borderRadius = 16;
const _iconSize = Math.max(WIDTH * 0.16, 44); // 최소 44px 보장

const Card = styled(TouchableOpacity)`
  padding: ${_spacing * 1.67}px;
  margin-bottom: ${_spacing * 1.33}px;
  border-radius: ${_borderRadius * 1.5}px;
`;

const IconContainer = styled(View)`
  width: ${_iconSize}px;
  height: ${_iconSize}px;
  border-radius: ${_borderRadius}px;
`;
```
