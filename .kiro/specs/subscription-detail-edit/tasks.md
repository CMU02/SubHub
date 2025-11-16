# Implementation Plan

- [x] 1. Navigation 및 타입 설정

  - MainStack에 SubscriptionDetail 라우트 추가
  - MainStackList 타입에 SubscriptionDetail 파라미터 정의
  - Home 화면의 SubscriptionCard onPress 핸들러 수정하여 상세 화면으로 네비게이션
  - _Requirements: 1.1, 1.5_

- [x] 2. Subscription Service 확장

  - `getSubscriptionById()` 함수 구현
  - ID로 특정 구독 조회 기능 추가
  - RLS 정책에 따라 본인 구독만 조회 가능하도록 user_id 필터링
  - 에러 처리 및 ServiceResponse 타입 반환
  - _Requirements: 1.1, 3.4_

- [x] 3. SubscriptionDetail 화면 기본 구조 생성

  - `screens/SubscriptionDetail.tsx` 파일 생성
  - Styled Components 정의 (Container, ScrollView, Section 등)
  - Route params에서 subscriptionId 추출
  - 기본 state 정의 (originalSubscription, isEditMode, isLoading 등)
  - _Requirements: 1.1, 1.2_

- [x] 4. 구독 정보 로드 및 읽기 모드 UI 구현

  - `loadSubscription()` 함수 구현하여 구독 정보 가져오기
  - 로딩 상태 처리 (ActivityIndicator 표시)
  - 에러 상태 처리 (ErrorView 컴포넌트 사용)
  - 이미지 섹션 구현 (이미지 또는 플레이스홀더 표시)
  - 기본 정보 섹션 구현 (서비스 이름, 카테고리)
  - 요금 정보 섹션 구현 (가격, 통화)
  - 결제 정보 섹션 구현 (결제 주기, 결제일, 결제 수단)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 6.1, 6.2, 6.3_

- [x] 5. 편집 모드 전환 기능 구현

  - "구독 수정" 버튼 추가 (읽기 모드 하단)
  - `enterEditMode()` 함수 구현
  - 편집 모드 진입 시 모든 필드를 state에 복사
  - 편집 모드에서 입력 필드로 UI 전환
  - _Requirements: 2.1_

- [x] 6. 편집 모드 입력 필드 구현

  - 서비스 이름 TextInput 구현 (1-50자 제한)
  - 카테고리 선택 PickerButton 및 Modal 구현
  - 커스텀 카테고리 입력 필드 구현 (카테고리가 "other"일 때)
  - 가격 TextInput 구현 (숫자만 입력, 쉼표 포맷팅)
  - 통화 선택 PickerButton 및 Modal 구현
  - 결제 주기 선택 PickerButton 및 Modal 구현
  - 결제일 TextInput 구현 (1-31 범위)
  - 결제 수단 선택 PickerButton 및 Modal 구현
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 7. 이미지 관리 기능 구현

  - 편집 모드에서 이미지 영역 탭 가능하도록 변경
  - "갤러리" 버튼 추가 및 `pickImage()` 함수 구현
  - 이미지 선택 시 미리보기 표시
  - "제거" 버튼 추가 및 `removeImage()` 함수 구현
  - 이미지 제거 시 플레이스홀더 표시
  - _Requirements: 5.1, 5.2, 5.5_

- [x] 8. 유효성 검증 로직 구현

  - `validateForm()` 함수 구현
  - 서비스 이름 검증 (1-50자)
  - 가격 검증 (0보다 큰 숫자)
  - 결제일 검증 (1-31 범위)
  - 유효하지 않은 입력 시 Alert 표시
  - _Requirements: 2.2, 2.3, 2.4_

- [x] 9. 저장 기능 구현

  - "저장" 버튼 추가 (편집 모드 하단)
  - `handleSave()` 함수 구현
  - 유효성 검증 통과 후 저장 진행
  - 새 이미지가 선택된 경우 Supabase Storage에 업로드
  - 이미지 업로드 실패 시 에러 처리
  - `updateSubscription()` 서비스 함수 호출
  - 저장 성공 시 성공 메시지 표시 및 읽기 모드로 전환
  - 저장 실패 시 에러 메시지 표시
  - 저장 중 로딩 상태 표시 (ActivityIndicator)
  - _Requirements: 2.5, 3.1, 3.2, 3.3, 5.3, 5.4_

- [x] 10. 취소 기능 구현

  - "취소" 버튼 추가 (편집 모드 하단)
  - `handleCancel()` 함수 구현
  - 변경사항 버리고 원본 데이터로 복원
  - 읽기 모드로 전환
  - _Requirements: 2.6_

- [ ] 11. 다국어 지원 추가

  - `locales/ko.json`에 subscriptionDetail 섹션 추가
  - `locales/en.json`에 영어 번역 추가
  - `locales/ja.json`에 일본어 번역 추가
  - 화면 제목, 버튼 텍스트, 라벨, 에러 메시지 등 번역 적용
  - 카테고리 및 결제 주기 번역 키 사용
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 12. 테마 지원 및 스타일 최적화

  - useTheme 훅 사용하여 라이트/다크 모드 색상 적용
  - 다크 모드 배경색 및 텍스트 색상 설정
  - 라이트 모드 배경색 및 텍스트 색상 설정
  - 입력 필드 포커스 시 시각적 피드백 추가
  - 버튼 탭 시 opacity 변경 (activeOpacity)
  - 섹션 카드 그림자 효과 추가
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 13. 에러 처리 강화

  - 네트워크 오류 처리 (재시도 옵션 제공)
  - 권한 오류 처리 (다른 사용자 구독 접근 시)
  - 구독 정보 로드 실패 시 ErrorView 표시
  - 이미지 업로드 실패 시 사용자에게 선택 옵션 제공
  - _Requirements: 3.3, 3.4, 3.5, 5.4_

- [ ]\* 14. 통합 테스트 작성
  - 구독 상세 화면 로드 테스트
  - 편집 모드 전환 테스트
  - 데이터 수정 및 저장 테스트
  - 취소 기능 테스트
  - 이미지 변경 테스트
  - 유효성 검증 테스트
  - _Requirements: 모든 요구사항_
