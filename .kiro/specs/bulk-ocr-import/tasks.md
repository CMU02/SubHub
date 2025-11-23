# Implementation Plan

- [x] 1. 타입 정의 및 기반 구조 설정
- [x] 1.1 ParsedSubscription 타입 확장

  - `types/Subscription.ts`에 `isFailed`, `ReviewItem`, `BulkSaveResult` 타입 추가
  - Navigation 타입에 `PrivacyIntro`, `BulkReview` 화면 추가
  - _Requirements: 3.6, 4.1_

- [x] 1.2 Bulk OCR Service 구현

  - `services/bulkOCRService.ts` 생성
  - 순차 처리 로직 구현 (최대 2개 병렬 처리 옵션)
  - 진행 상태 콜백 제공
  - 실패 항목 추적 및 메모리 해제
  - _Requirements: 3.2, 3.3, 3.6, 7.2, 7.3_

- [ ]\* 1.3 Property test for Bulk OCR Service

  - **Property 2: 순차 처리 보장**
  - **Property 4: 실패 항목 처리 계속**
  - **Property 11: 병렬 처리 제한**
  - **Property 12: 메모리 해제**
  - **Validates: Requirements 3.2, 3.6, 7.2, 7.3**

- [x] 2. 이미지 처리 및 압축 로직
- [x] 2.1 이미지 압축 로직 개선

  - `utils/imageCompressor.ts`에 배치 압축 함수 추가
  - 5MB 이상 이미지를 2MB로 압축
  - 압축 진행 상태 콜백 제공
  - _Requirements: 7.1_

- [ ]\* 2.2 Property test for image compression

  - **Property 10: 대용량 이미지 압축**
  - **Validates: Requirements 7.1**

- [x] 3. Privacy Intro Screen 구현
- [x] 3.1 Privacy Intro Screen UI 생성

  - `screens/PrivacyIntroScreen.tsx` 생성
  - 자물쇠/방패 아이콘 (페이드 인 애니메이션)
  - 타이틀, 서브타이틀, 액션 버튼 구현
  - 다크 모드 지원
  - _Requirements: 1.3, 1.4, 1.5, 1.6_

- [x] 3.2 다중 이미지 선택 기능 구현

  - `expo-image-picker`의 `allowsMultipleSelection: true` 옵션 사용
  - 최대 10장 제한 로직
  - 선택 완료 후 배치 OCR 처리 호출
  - _Requirements: 2.1, 2.2, 2.3_

- [ ]\* 3.3 Property test for image selection

  - **Property 1: 이미지 선택 개수 제한**
  - **Validates: Requirements 2.2**

- [x] 4. Bulk Review Screen 구현
- [x] 4.1 Bulk Review Screen 기본 구조

  - `screens/BulkReviewScreen.tsx` 생성
  - 헤더 (타이틀, 뒤로가기 버튼)
  - 스크롤 가능한 리스트 컨테이너
  - 하단 고정 저장 버튼
  - 빈 상태 처리
  - _Requirements: 4.1, 4.2, 4.3, 4.11_

- [x] 4.2 Subscription Review Item 컴포넌트

  - `components/bulk-review/SubscriptionReviewItem.tsx` 생성
  - 서비스 이름, 금액 표시
  - 편집/삭제 버튼
  - 오류 상태 표시 (빨간색 테두리)
  - 인라인 편집 모드
  - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.8_

- [ ]\* 4.3 Property test for review item

  - **Property 5: 리뷰 항목 필수 요소 포함**
  - **Property 6: 항목 삭제 즉시 반영**
  - **Validates: Requirements 4.4, 4.8**

- [x] 4.4 Edit Subscription Modal 구현

  - `components/bulk-review/EditSubscriptionModal.tsx` 생성
  - 서비스 이름, 금액 입력 필드
  - 저장/취소 버튼
  - 유효성 검증
  - _Requirements: 4.6, 4.7_

- [x] 4.5 Empty Review State 컴포넌트

  - `components/bulk-review/EmptyReviewState.tsx` 생성
  - "인식된 구독이 없습니다" 메시지
  - "직접 입력하기" 버튼
  - _Requirements: 4.11_

- [x] 5. 유효성 검증 및 저장 로직
- [x] 5.1 리뷰 항목 유효성 검증 구현

  - 서비스 이름 비어있지 않음 확인
  - 금액 0 이상 확인
  - 오류 항목 강조 표시
  - _Requirements: 5.1, 5.2_

- [ ]\* 5.2 Property test for validation

  - **Property 7: 저장 전 전체 유효성 검증**
  - **Property 8: 유효하지 않은 항목 강조**
  - **Validates: Requirements 5.1, 5.2**

- [x] 5.3 배치 저장 로직 구현

  - Supabase에 순차 저장
  - 진행 상태 표시 ("2 / 5 저장 중...")
  - 부분 실패 처리 (일부 성공, 일부 실패)
  - 성공 토스트 메시지
  - _Requirements: 5.3, 5.4, 5.5, 5.6, 5.8, 5.9_

- [ ]\* 5.4 Property test for save message

  - **Property 9: 저장 성공 메시지 형식**
  - **Validates: Requirements 5.6**

- [x] 6. Add Method Bottom Sheet 구현
- [x] 6.1 Bottom Sheet 컴포넌트 생성

  - `components/home/AddMethodBottomSheet.tsx` 생성
  - 타이틀 및 3개 옵션 카드
  - 슬라이드 업 애니메이션
  - 외부 영역 탭 시 닫기
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.9_

- [x] 6.2 Home Screen에 Bottom Sheet 통합

  - `screens/Home.tsx` 수정
  - FAB 탭 시 Bottom Sheet 표시
  - 옵션 선택 시 해당 화면으로 네비게이션
  - _Requirements: 6.1, 6.6, 6.7, 6.8_

- [x] 7. 배치 OCR 처리 플로우 연결
- [x] 7.1 Privacy Intro에서 배치 OCR 호출

  - 이미지 선택 완료 후 Bulk OCR Service 호출
  - 로딩 오버레이 표시
  - 진행 상태 업데이트 ("3 / 5 분석 중...")
  - _Requirements: 3.1, 3.3, 3.9_

- [ ]\* 7.2 Property test for progress format

  - **Property 3: 진행 상태 형식 일관성**
  - **Validates: Requirements 3.3**

- [x] 7.2 배치 OCR 완료 후 Review Screen 이동

  - 파싱된 결과를 Review Screen으로 전달
  - 실패 항목 포함 처리
  - _Requirements: 3.7, 3.8_

- [x] 8. 에러 핸들링 및 복구
- [x] 8.1 권한 거부 처리

  - 갤러리 권한 거부 시 알림 다이얼로그
  - 설정 앱으로 이동 버튼
  - _Requirements: 10.1_

- [x] 8.2 배치 처리 오류 처리

  - 네트워크 오류 처리
  - 메모리 부족 처리
  - 부분 실패 처리
  - _Requirements: 3.8, 7.4, 10.2_

- [x] 8.3 저장 실패 처리

  - Supabase 오류 처리
  - 재시도 버튼 제공
  - 실패 항목 유지
  - _Requirements: 5.8, 5.9, 10.3, 10.4_

- [x] 8.4 취소 및 복귀 처리

  - 뒤로가기 시 확인 다이얼로그
  - 임시 데이터 삭제
  - _Requirements: 4.12, 10.5, 10.6_

- [x] 9. Checkpoint - 기본 기능 테스트

  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. 다국어 지원 추가
- [x] 10.1 번역 키 추가

  - `locales/ko.json`, `locales/en.json`, `locales/ja.json`에 번역 추가
  - `bulkImport`, `addMethod` 섹션 추가
  - 복수형 처리 (한국어, 영어, 일본어)
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ]\* 10.2 Property test for pluralization

  - **Property 13: 다국어 복수형 처리**
  - **Validates: Requirements 9.3**

- [x] 10.2 모든 화면에 번역 적용

  - Privacy Intro Screen
  - Bulk Review Screen
  - Add Method Bottom Sheet
  - 토스트 메시지
  - _Requirements: 9.1, 9.2, 9.4_

- [x] 11. 성능 최적화 및 접근성
- [x] 11.1 애니메이션 및 햅틱 피드백

  - 자물쇠 아이콘 페이드 인 애니메이션
  - 항목 삭제 슬라이드 아웃 애니메이션
  - 버튼 탭 시 햅틱 피드백
  - _Requirements: 8.6, 8.7, 8.8_

- [x] 11.2 접근성 레이블 추가

  - 모든 버튼에 `accessibilityLabel` 추가
  - 스크린 리더 지원
  - 색상 대비 확인
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ]\* 11.3 Unit tests for UI components

  - Privacy Intro Screen 렌더링 테스트
  - Bulk Review Screen 상태 관리 테스트
  - Bottom Sheet 애니메이션 테스트

- [x] 12. Final Checkpoint - 전체 플로우 테스트
  - Ensure all tests pass, ask the user if questions arise.
