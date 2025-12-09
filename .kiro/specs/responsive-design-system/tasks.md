# Implementation Plan

- [x] 1. 프로젝트 설정 및 테스트 환경 구성

  - [x] 1.1 fast-check 라이브러리 설치 및 테스트 환경 설정
    - `npm install --save-dev fast-check` 실행
    - `__tests__/responsive/` 디렉토리 생성
    - Jest 설정에서 새 테스트 디렉토리 인식 확인
    - _Requirements: 5.1_

- [-] 2. 반응형 유틸리티 함수 구현

  - [x] 2.1 반응형 계산 유틸리티 모듈 생성

    - `utils/responsive.ts` 파일 생성
    - clampedSize, responsiveWidth, responsiveHeight 함수 구현
    - 기본 상수 정의 (\_minTouchTarget = 44, \_spacing = 12, \_borderRadius = 16)
    - safeSize 함수 구현 (NaN/Infinity 방어)
    - _Requirements: 4.1, 4.2, 5.1, 5.2, 5.3_

  - [ ]\* 2.2 반응형 계산 유틸리티 함수 단위 테스트 작성

    - `__tests__/responsive/responsiveCalculations.test.ts` 파일 생성
    - clampedSize, responsiveWidth, responsiveHeight 함수 단위 테스트
    - Edge case 테스트 (매우 작은/큰 화면, NaN, Infinity)
    - _Requirements: 3.1, 3.2_

  - [ ]\* 2.3 Property 1 테스트 작성: Touch Target Minimum Size
    - **Property 1: Touch Target Minimum Size**
    - **Validates: Requirements 4.1, 4.2**
    - `__tests__/responsive/responsiveProperties.test.ts` 파일 생성
    - fast-check로 랜덤 화면 크기 생성 (240px ~ 1200px)
    - 터치 타겟 크기가 항상 44x44 이상인지 검증
    - _Requirements: 4.1, 4.2_

## 3. Checkpoint - 유틸리티 테스트 통과 확인

- [x] 3. Checkpoint

  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Home 화면 컴포넌트 리팩토링 (High Priority)

  - [x] 4.1 SubscriptionCard 컴포넌트 반응형 리팩토링

    - `components/home/SubscriptionCard.tsx` 수정
    - Dimensions import 및 WIDTH 상수 정의
    - Card padding (20px → \_spacing _ 1.67), margin-bottom (16px → \_spacing _ 1.33), border-radius (24px → \_borderRadius \* 1.5) 반응형 변환
    - IconContainer 크기 (64px → WIDTH \* 0.16, 최소 44px) 반응형 변환
    - DeleteButton 크기 (32px → WIDTH \* 0.08, 최소 32px) 반응형 변환
    - _Requirements: 3.1, 3.3, 4.1, 6.1_

  - [ ]\* 4.2 Property 2 테스트 작성: Proportional Component Sizing

    - **Property 2: Proportional Component Sizing**
    - **Validates: Requirements 6.1, 6.3, 6.4**
    - 컴포넌트 크기가 화면 크기에 비례하는지 검증
    - 다양한 화면 크기에서 비율 일관성 테스트
    - _Requirements: 6.1, 6.3_

  - [x] 4.3 ExpenseDashboard 컴포넌트 반응형 리팩토링

    - `components/home/ExpenseDashboard.tsx` 수정
    - Dimensions import 및 WIDTH/HEIGHT 상수 정의
    - DashboardContainer margin, padding (16px → \_spacing \* 1.33), border-radius 반응형 변환
    - CurrencyButton, CycleToggleButton 최소 크기 44px 이미 적용됨 (확인만)
    - AmountText font-size (32px → clampedSize(WIDTH \* 0.08, 24, 36)) 반응형 변환
    - _Requirements: 3.1, 3.3, 4.1, 6.3_

  - [x] 4.4 FloatingActionButton 컴포넌트 반응형 리팩토링

    - `components/home/FloatingActionButton.tsx` 수정
    - Dimensions import 및 WIDTH 상수 정의
    - FAB 크기 (64px → clampedSize(WIDTH \* 0.16, 56, 72)) 반응형 변환
    - PulseCircle 크기 FAB과 동기화
    - FABContainer right position (20px → \_spacing \* 1.67) 반응형 변환
    - _Requirements: 3.1, 4.1, 4.2_

  - [x] 4.5 AddMethodBottomSheet 컴포넌트 반응형 리팩토링

    - `components/home/AddMethodBottomSheet.tsx` 수정
    - Dimensions import 및 WIDTH 상수 정의
    - BottomSheetContainer border-radius (24px → \_borderRadius _ 1.5), padding (24px → \_spacing _ 2) 반응형 변환
    - HandleBar 너비 (40px → WIDTH \* 0.1) 반응형 변환
    - IconContainer 크기 (48px → clampedSize(WIDTH \* 0.12, 44, 56)) 반응형 변환
    - OptionCard padding (16px → \_spacing \* 1.33) 반응형 변환
    - _Requirements: 3.1, 4.1, 6.4_

  - [ ]\* 4.6 Property 3 테스트 작성: Modal Height Constraint
    - **Property 3: Modal Height Constraint**
    - **Validates: Requirements 6.2**
    - 모달/바텀시트 최대 높이가 화면 높이의 지정 비율 이하인지 검증
    - 다양한 화면 높이에서 제약 조건 테스트
    - _Requirements: 6.2_

## 5. Checkpoint - Home 컴포넌트 테스트 통과 확인

- [x] 5. Checkpoint

  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. AddSubscription 화면 리팩토링 (Medium Priority)

  - [x] 6.1 AddSubscription 화면 반응형 리팩토링

    - `screens/AddSubscription.tsx` 수정
    - Dimensions import 및 WIDTH/HEIGHT 상수 정의
    - FormContainer padding (20px → \_spacing \* 1.67) 반응형 변환
    - SectionCard border-radius (16px → \_borderRadius), padding (20px → \_spacing _ 1.67), margin-bottom (16px → \_spacing _ 1.33) 반응형 변환
    - InputContainer padding (14px 16px → \_spacing _ 1.17 \_spacing _ 1.33), border-radius (12px → \_borderRadius \* 0.75) 반응형 변환
    - ColorButton 크기 (56px → clampedSize(WIDTH \* 0.14, 44, 64)) 반응형 변환
    - ModalContent max-height (500px → HEIGHT \* 0.6) 반응형 변환
    - _Requirements: 3.1, 3.3, 4.1, 6.2_

  - [x] 6.2 Home 화면 반응형 리팩토링
    - `screens/Home.tsx` 수정
    - Dimensions import 및 WIDTH 상수 정의
    - SubscriptionList padding (20px 16px → \_spacing _ 1.67 \_spacing _ 1.33) 반응형 변환
    - contentContainerStyle paddingBottom (100 → HEIGHT \* 0.12) 반응형 변환
    - _Requirements: 3.1, 3.3_

## 7. Checkpoint - Medium Priority 리팩토링 완료

- [x] 7. Checkpoint

  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. 추가 화면 및 컴포넌트 리팩토링 (Lower Priority)

  - [x] 8.1 SubscriptionDetail 화면 반응형 리팩토링

    - `screens/SubscriptionDetail.tsx` 수정
    - Dimensions import 및 WIDTH/HEIGHT 상수 정의
    - FormContainer, SectionCard, InputField, PickerButton 스타일 반응형 변환
    - ModalContent max-height (500px → HEIGHT \* 0.6) 반응형 변환
    - ColorButton 크기 (56px → clampedSize(WIDTH \* 0.14, 44, 64)) 반응형 변환
    - _Requirements: 3.1, 3.3, 4.1, 6.2_

  - [x] 8.2 BulkReviewScreen 및 관련 컴포넌트 반응형 리팩토링

    - `screens/BulkReviewScreen.tsx` 수정
    - `components/bulk-review/SubscriptionReviewItem.tsx` 수정
    - `components/bulk-review/EditSubscriptionModal.tsx` 수정
    - 리스트 아이템, 모달 스타일 반응형 변환
    - _Requirements: 3.1, 3.3_

  - [x] 8.3 Settings 화면 반응형 리팩토링

    - `screens/Settings.tsx` 수정
    - 설정 항목 카드, 버튼 스타일 반응형 변환
    - _Requirements: 3.1, 3.3_

  - [x] 8.4 기타 컴포넌트 반응형 리팩토링
    - `components/EmptyState.tsx` 수정
    - `components/Toast.tsx` 수정
    - `components/Loading.tsx` 이미 Dimensions 사용 중 (확인만)
    - 공통 컴포넌트 스타일 반응형 변환
    - _Requirements: 3.1, 3.3_

## 9. Final Checkpoint - 전체 테스트 통과 확인

- [x] 9. Final Checkpoint
  - Ensure all tests pass, ask the user if questions arise.
