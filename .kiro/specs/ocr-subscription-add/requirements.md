# Requirements Document

## Introduction

OCR 기반 구독 추가 기능은 사용자가 결제 내역 스크린샷이나 앱 화면 이미지를 통해 구독 서비스 정보를 자동으로 추출하고 등록할 수 있도록 하는 기능입니다. 이 기능은 수동 입력의 번거로움을 줄이고, 사용자 경험을 개선하여 구독 등록 프로세스를 간소화합니다.

현재 앱에는 이미 카메라 캡처 UI(`CameraCapture.tsx`)와 갤러리 선택 기능이 구현되어 있으며, ML Kit 텍스트 인식 라이브러리(`@react-native-ml-kit/text-recognition`)가 통합되어 있습니다. 이번 작업에서는 촬영/선택된 이미지에서 OCR을 통해 구독 정보를 추출하고, 이를 자동으로 입력하는 폼 화면 및 저장 기능을 구현합니다.

## Requirements

### Requirement 1: 이미지 캡처 및 OCR 처리 연동

**User Story:** As a user, I want the app to automatically process the image I captured or selected, so that I can quickly extract subscription information without additional steps.

#### Acceptance Criteria

1. WHEN 사용자가 카메라 화면에서 촬영 버튼을 누름 THEN 시스템 SHALL 사진을 촬영하고 이미지 URI를 생성
2. WHEN 사용자가 갤러리 버튼을 누르고 이미지를 선택 THEN 시스템 SHALL 선택된 이미지의 URI를 가져오기
3. WHEN 이미지 URI가 생성됨 THEN 시스템 SHALL 즉시 OCR 처리 단계로 이동하고 로딩 인디케이터를 표시
4. WHEN 사용자가 카메라 화면에서 뒤로가기 버튼을 누름 THEN 시스템 SHALL OCR 처리를 취소하고 이전 화면으로 이동

### Requirement 2: OCR 텍스트 추출

**User Story:** As a user, I want the app to automatically extract text from my subscription receipt or app screenshot, so that I don't have to manually type the information.

#### Acceptance Criteria

1. WHEN 이미지 URI가 전달됨 THEN 시스템 SHALL ML Kit Text Recognition API(`@react-native-ml-kit/text-recognition`)를 사용하여 이미지에서 모든 텍스트를 추출
2. WHEN OCR 처리가 진행 중 THEN 시스템 SHALL 전체 화면 로딩 오버레이와 "이미지 분석 중..." 메시지를 표시
3. WHEN OCR 처리가 5초 이상 소요 THEN 시스템 SHALL "조금만 기다려주세요..." 추가 메시지를 표시
4. IF OCR 처리가 실패하거나 텍스트를 추출할 수 없음 THEN 시스템 SHALL "텍스트를 인식할 수 없습니다. 수동으로 입력해주세요" 토스트 메시지를 표시하고 빈 폼 화면으로 이동
5. IF OCR 처리 중 네트워크 또는 시스템 오류 발생 THEN 시스템 SHALL "오류가 발생했습니다. 다시 시도해주세요" 알림을 표시하고 카메라 화면으로 복귀
6. WHEN OCR이 성공적으로 완료 THEN 시스템 SHALL 추출된 텍스트 전체를 파싱 단계로 전달

### Requirement 3: 구독 정보 파싱 및 식별

**User Story:** As a user, I want the app to intelligently identify the subscription service name and price from the extracted text, so that the information is automatically filled in for me.

#### Acceptance Criteria

1. WHEN OCR 텍스트 추출이 완료 THEN 시스템 SHALL 추출된 텍스트에서 구독 서비스 이름 패턴을 정규식 또는 키워드 매칭으로 식별 (예: "Netflix", "넷플릭스", "유튜브 프리미엄", "YouTube Premium", "쿠팡 와우", "Spotify", "Apple Music", "멜론", "Melon" 등 최소 20개 이상의 주요 서비스)
2. WHEN 텍스트에서 여러 서비스 이름이 발견됨 THEN 시스템 SHALL 텍스트 내 위치와 빈도를 고려하여 가장 신뢰도가 높은 서비스 이름을 선택
3. WHEN OCR 텍스트 추출이 완료 THEN 시스템 SHALL 정규식을 사용하여 금액 패턴을 식별 (지원 형식: "17,000원", "₩9,900", "$9.99", "USD 12.99", "9900원", "9,900 KRW" 등)
4. WHEN 텍스트에서 금액을 찾음 THEN 시스템 SHALL 숫자만 추출하여 정수로 변환 (쉼표, 통화 기호, 공백 제거)
5. IF 여러 개의 금액이 발견됨 THEN 시스템 SHALL 가장 큰 금액을 구독료로 선택 (단, 100원 미만 또는 1,000,000원 초과 금액은 제외)
6. IF 서비스 이름을 찾을 수 없음 THEN 시스템 SHALL 서비스 이름 필드를 빈 상태로 설정
7. IF 금액을 찾을 수 없음 THEN 시스템 SHALL 요금 필드를 빈 상태로 설정
8. WHEN 파싱이 완료 THEN 시스템 SHALL 파싱된 서비스 이름과 금액을 구독 정보 추가 폼 화면으로 전달

### Requirement 4: 구독 정보 입력 폼

**User Story:** As a user, I want to review and edit the automatically extracted subscription information before saving, so that I can ensure the accuracy of the data.

#### Acceptance Criteria

1. WHEN 파싱이 완료 THEN 시스템 SHALL 새로운 구독 정보 추가 폼 화면(`AddSubscription` 또는 유사 화면)으로 네비게이션
2. WHEN 폼 화면이 표시 THEN 시스템 SHALL "서비스 이름" 텍스트 입력 필드에 파싱된 서비스 이름을 자동으로 채우기 (값이 없으면 빈 상태)
3. WHEN 폼 화면이 표시 THEN 시스템 SHALL "요금" 텍스트 입력 필드에 파싱된 금액을 숫자 형식으로 자동 채우기 (값이 없으면 빈 상태)
4. WHEN 사용자가 텍스트 필드를 탭 THEN 시스템 SHALL 키보드를 활성화하고 사용자가 자유롭게 내용을 수정할 수 있도록 허용
5. WHEN 폼 화면이 표시 THEN 시스템 SHALL "구독 추가하기" 또는 "저장" 버튼을 화면 하단에 표시
6. IF "서비스 이름" 필드가 비어있음 THEN 시스템 SHALL 플레이스홀더로 "예: Netflix, 유튜브 프리미엄"을 표시
7. IF "요금" 필드가 비어있음 THEN 시스템 SHALL 플레이스홀더로 "예: 9900"을 표시
8. WHEN 사용자가 "요금" 필드를 탭 THEN 시스템 SHALL 숫자 키패드(numeric keyboard)를 표시
9. WHEN 사용자가 폼 화면에서 뒤로가기 버튼을 누름 THEN 시스템 SHALL 입력 중인 데이터를 버리고 이전 화면으로 이동
10. WHEN 폼 화면이 표시 THEN 시스템 SHALL 현재 테마(라이트/다크 모드)에 맞는 스타일을 적용

### Requirement 5: 구독 정보 저장 및 확인

**User Story:** As a user, I want to save the subscription information with a single tap, so that I can quickly add subscriptions to my list.

#### Acceptance Criteria

1. WHEN 사용자가 "구독 추가하기" 버튼을 탭 THEN 시스템 SHALL 입력된 정보의 유효성을 검증
2. IF "서비스 이름" 필드가 비어있거나 공백만 포함 THEN 시스템 SHALL "서비스 이름을 입력해주세요" 토스트 메시지를 3초간 표시하고 저장을 중단
3. IF "요금" 필드가 비어있거나 0 이하의 값 THEN 시스템 SHALL "유효한 요금을 입력해주세요" 토스트 메시지를 3초간 표시하고 저장을 중단
4. WHEN 입력 정보가 유효함 THEN 시스템 SHALL 로딩 인디케이터를 표시하고 구독 정보를 Supabase 데이터베이스에 저장
5. WHEN 저장 요청이 진행 중 THEN 시스템 SHALL "구독 추가하기" 버튼을 비활성화하여 중복 요청 방지
6. WHEN 저장이 성공 THEN 시스템 SHALL "구독이 추가되었습니다" 성공 토스트 메시지를 2초간 표시
7. WHEN 저장이 성공 THEN 시스템 SHALL 홈 화면(`Home`)으로 네비게이션하고 구독 목록을 새로고침
8. IF 저장 중 네트워크 오류 발생 THEN 시스템 SHALL "네트워크 연결을 확인해주세요" 토스트 메시지를 표시하고 폼 화면 유지
9. IF 저장 중 데이터베이스 오류 발생 THEN 시스템 SHALL "구독 추가에 실패했습니다. 다시 시도해주세요" 토스트 메시지를 표시하고 폼 화면 유지

### Requirement 6: 사용자 경험 및 접근성

**User Story:** As a user, I want a smooth and intuitive experience when adding subscriptions via OCR, so that I can complete the task efficiently.

#### Acceptance Criteria

1. WHEN 화면 전환이 발생 THEN 시스템 SHALL React Navigation의 기본 애니메이션(300ms 이내)을 사용하여 부드러운 전환 제공
2. WHEN 사용자가 뒤로가기 버튼을 탭 THEN 시스템 SHALL 이전 화면으로 네비게이션하고, 진행 중인 OCR 데이터는 메모리에서 제거
3. WHEN OCR 처리 또는 저장 중 로딩 상태 THEN 시스템 SHALL 전체 화면 오버레이 또는 버튼 비활성화로 추가 액션 방지
4. WHEN 토스트 메시지가 표시 THEN 시스템 SHALL 3초 후 자동으로 사라지도록 설정
5. WHEN 폼 화면에서 키보드가 활성화 THEN 시스템 SHALL `KeyboardAvoidingView` 또는 `ScrollView`를 사용하여 입력 필드가 키보드에 가려지지 않도록 처리
6. WHEN 다크 모드가 활성화 THEN 시스템 SHALL `useColors()` 훅을 통해 모든 화면과 컴포넌트에 다크 테마 색상 적용
7. WHEN 사용자가 OCR 처리 중 앱을 백그라운드로 전환 THEN 시스템 SHALL OCR 처리를 계속 진행하고, 포그라운드 복귀 시 결과를 표시

### Requirement 7: 성능 및 안정성

**User Story:** As a user, I want the OCR feature to work quickly and reliably, so that I don't experience delays or crashes.

#### Acceptance Criteria

1. WHEN 이미지 크기가 5MB 이상 THEN 시스템 SHALL `expo-image-manipulator` 또는 유사 라이브러리를 사용하여 이미지를 최대 2MB로 압축
2. WHEN OCR 처리가 진행 THEN 시스템 SHALL 처리 완료 후 이미지 데이터를 메모리에서 해제하여 메모리 누수 방지
3. WHEN OCR 처리가 15초 이상 소요 THEN 시스템 SHALL 타임아웃 처리하고 "처리 시간이 너무 오래 걸립니다. 다시 시도해주세요" 토스트 메시지 표시 후 카메라 화면으로 복귀
4. WHEN OCR 처리 중 예외(exception) 발생 THEN 시스템 SHALL 에러를 로깅하고 사용자에게 "오류가 발생했습니다" 메시지를 표시
5. WHEN 사용자가 동일 세션에서 3회 이상 OCR 실패 THEN 시스템 SHALL "자동 인식이 어려운 이미지입니다. 직접 입력하시겠어요?" 확인 다이얼로그를 표시하고, 확인 시 빈 폼 화면으로 이동
6. WHEN OCR 처리가 성공 THEN 시스템 SHALL 평균 3초 이내에 파싱 결과를 반환 (95 percentile 기준)
