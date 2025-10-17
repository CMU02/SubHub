# Implementation Plan

- [x] 1. 타입 정의 및 기반 구조 설정

  - TypeScript 타입과 인터페이스를 정의하여 전체 구현의 기반을 마련합니다
  - Navigation 타입을 확장하여 새로운 화면을 추가합니다
  - _Requirements: 4.1, 4.2_

- [x] 1.1 Subscription 타입 정의

  - `types/Subscription.ts` 파일 생성
  - `Subscription`, `CreateSubscriptionInput` 인터페이스 정의
  - OCR 결과 타입 (`OCRResult`, `ParsedSubscription`) 정의
  - _Requirements: 4.1, 4.2, 5.4_

- [x] 1.2 Navigation 타입 확장

  - `navigations/MainStack.tsx`에 `AddSubscription` 라우트 추가
  - `MainStackList` 타입에 `AddSubscription` 파라미터 정의
  - _Requirements: 4.1_

- [x] 2. OCR 서비스 구현

  - ML Kit Text Recognition을 사용하여 이미지에서 텍스트를 추출하는 서비스를 구현합니다
  - 이미지 압축 및 타임아웃 처리를 포함합니다
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 7.1, 7.3, 7.4_

- [x] 2.1 OCR 서비스 기본 구조 생성

  - `services/ocrService.ts` 파일 생성
  - `recognizeText` 함수 구현 (ML Kit API 호출)
  - 에러 타입 정의 (`OCRErrorType`, `OCRError`)
  - _Requirements: 2.1, 2.6_

- [x] 2.2 이미지 압축 로직 구현

  - `utils/imageCompressor.ts` 파일 생성
  - 5MB 이상 이미지를 2MB로 압축하는 함수 구현
  - `expo-image-manipulator` 사용 (필요시 설치)
  - _Requirements: 7.1_

- [x] 2.3 타임아웃 및 에러 핸들링 추가

  - 15초 타임아웃 로직 구현
  - OCR 실패 시 적절한 에러 메시지 반환
  - 에러 로깅 추가
  - _Requirements: 2.4, 2.5, 7.3, 7.4_

- [x] 3. 구독 정보 파서 구현

  - OCR로 추출된 텍스트에서 서비스 이름과 금액을 파싱하는 로직을 구현합니다
  - 정규식과 키워드 매칭을 사용합니다
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 3.1 파서 서비스 기본 구조 생성

  - `services/subscriptionParser.ts` 파일 생성
  - `parse` 함수 기본 구조 구현
  - 주요 구독 서비스 키워드 리스트 정의 (20개 이상)
  - _Requirements: 3.1, 3.8_

- [x] 3.2 서비스 이름 파싱 로직 구현

  - 정규식 및 키워드 매칭으로 서비스 이름 추출
  - 대소문자 무시, 공백 허용
  - 여러 서비스 발견 시 신뢰도 기반 선택 로직
  - _Requirements: 3.1, 3.2, 3.6_

- [x] 3.3 금액 파싱 로직 구현

  - 정규식으로 금액 패턴 추출 (원, KRW, USD, $, ₩ 등)
  - 쉼표, 통화 기호 제거 후 숫자로 변환
  - 100원 미만, 1,000,000원 초과 필터링
  - 여러 금액 발견 시 가장 큰 값 선택
  - _Requirements: 3.3, 3.4, 3.5, 3.7_

- [x] 3.4 파서 단위 테스트 작성

  - 다양한 텍스트 입력에 대한 테스트 케이스 작성
  - 엣지 케이스 테스트 (금액 없음, 서비스 이름 없음 등)
  - _Requirements: 3.1, 3.3_

- [x] 4. AddSubscription 화면 구현

  - OCR 결과를 표시하고 사용자가 수정할 수 있는 폼 화면을 구현합니다
  - 유효성 검증 및 Supabase 저장 기능을 포함합니다
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_

- [x] 4.1 AddSubscription 화면 기본 구조 생성

  - `screens/AddSubscription.tsx` 파일 생성
  - 기본 레이아웃 및 스타일 컴포넌트 정의
  - Navigation props 및 route params 타입 정의
  - _Requirements: 4.1, 4.2, 4.10_

- [x] 4.2 입력 폼 UI 구현

  - 서비스 이름 TextInput 컴포넌트
  - 요금 TextInput 컴포넌트 (숫자 키패드)
  - 플레이스홀더 설정
  - Safe Area 및 KeyboardAvoidingView 적용
  - _Requirements: 4.2, 4.3, 4.6, 4.7, 4.8, 6.5_

- [x] 4.3 상태 관리 및 초기값 설정

  - useState로 serviceName, price, isLoading, errors 상태 관리
  - route params에서 초기값 설정 (OCR 결과)
  - _Requirements: 4.2, 4.3_

- [x] 4.4 유효성 검증 로직 구현

  - 서비스 이름 검증 (비어있지 않음, 공백만 포함하지 않음)
  - 요금 검증 (숫자, 0보다 큼)
  - 에러 메시지 표시 (토스트)
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 4.5 Supabase 저장 기능 구현

  - 구독 추가하기 버튼 핸들러
  - Supabase insert 쿼리 실행
  - 로딩 상태 관리 및 버튼 비활성화
  - 성공 시 홈 화면으로 네비게이션
  - _Requirements: 5.4, 5.5, 5.6, 5.7_

- [x] 4.6 에러 핸들링 및 토스트 메시지

  - 네트워크 오류 처리
  - 데이터베이스 오류 처리
  - 토스트 메시지 컴포넌트 또는 라이브러리 사용
  - _Requirements: 5.8, 5.9, 6.4_

- [x] 4.7 테마 및 스타일링 적용

  - useColors() 훅으로 라이트/다크 모드 지원
  - styled-components로 일관된 스타일 적용
  - _Requirements: 4.10, 6.6_

- [x] 5. CameraCapture 화면 수정 및 OCR 연동

  - 기존 카메라 화면에 OCR 처리 로직을 추가합니다
  - 촬영/선택된 이미지를 OCR 서비스로 전달하고 결과를 AddSubscription 화면으로 전달합니다
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.2, 6.2, 6.3, 7.5_

- [x] 5.1 OCR 처리 함수 구현

  - `processImageWithOCR` 함수 생성
  - ocrService.recognizeText 호출
  - subscriptionParser.parse 호출
  - 결과를 AddSubscription 화면으로 전달
  - _Requirements: 1.3, 1.4, 2.2_

- [x] 5.2 handleTakePicture 함수 수정

  - 사진 촬영 후 processImageWithOCR 호출
  - 로딩 상태 표시
  - _Requirements: 1.1_

- [x] 5.3 handlePickImage 함수 수정

  - 이미지 선택 후 processImageWithOCR 호출
  - 로딩 상태 표시
  - _Requirements: 1.2_

- [x] 5.4 로딩 오버레이 UI 추가

  - OCR 처리 중 전체 화면 로딩 인디케이터
  - "이미지 분석 중..." 메시지 표시
  - 5초 이상 소요 시 "조금만 기다려주세요..." 추가 메시지
  - _Requirements: 2.2, 2.3, 6.3_

- [x] 5.5 OCR 실패 처리

  - OCR 실패 시 토스트 메시지 표시
  - 빈 폼으로 AddSubscription 화면 이동
  - 연속 3회 실패 시 확인 다이얼로그 표시
  - _Requirements: 2.4, 2.5, 7.5_

- [x] 6. Navigation 라우트 등록

  - MainStack에 AddSubscription 화면을 등록합니다
  - 헤더 설정 및 스타일을 적용합니다
  - _Requirements: 4.1, 6.1_

- [x] 6.1 MainStack에 AddSubscription 라우트 추가

  - Stack.Screen 컴포넌트 추가
  - 헤더 타이틀 "구독 추가" 설정
  - 헤더 스타일 적용 (테마 색상)
  - _Requirements: 4.1, 6.1_

- [x] 7. Supabase 데이터베이스 설정

  - subscriptions 테이블을 생성하고 RLS 정책을 설정합니다
  - _Requirements: 5.4_

- [x] 7.1 subscriptions 테이블 생성

  - Supabase 대시보드 또는 마이그레이션으로 테이블 생성
  - 필드: id, user_id, service_name, price, created_at, updated_at
  - 인덱스 생성 (user_id)
  - _Requirements: 5.4_

- [x] 7.2 RLS 정책 설정

  - 사용자는 자신의 구독만 조회/수정 가능하도록 정책 설정
  - INSERT, SELECT, UPDATE, DELETE 정책 정의
  - _Requirements: 5.4_

- [x] 8. 통합 테스트 및 최적화

  - 전체 플로우를 테스트하고 성능을 최적화합니다
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.2, 7.6_

- [x] 8.1 전체 플로우 통합 테스트

  - 카메라 촬영 → OCR → 폼 → 저장 → 홈 화면 플로우 테스트
  - 갤러리 선택 → OCR → 폼 → 저장 → 홈 화면 플로우 테스트
  - OCR 실패 시나리오 테스트
  - _Requirements: 6.1, 6.2_

- [x] 8.2 성능 최적화

  - OCR 처리 시간 측정 및 최적화
  - 메모리 사용량 모니터링
  - 이미지 압축 효과 검증
  - _Requirements: 7.2, 7.6_

- [x] 8.3 다크 모드 및 접근성 테스트

  - 라이트/다크 모드에서 UI 확인
  - 키보드 처리 확인
  - 토스트 메시지 표시 확인
  - _Requirements: 6.4, 6.5, 6.6_

- [x] 8.4 에러 시나리오 테스트
  - 네트워크 오류 시뮬레이션
  - 타임아웃 시나리오 테스트
  - 연속 실패 시나리오 테스트
  - _Requirements: 7.3, 7.4, 7.5_
