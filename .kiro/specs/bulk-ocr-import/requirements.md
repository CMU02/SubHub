# Requirements Document

## Introduction

프라이버시 중심 대량 구독 가져오기(Bulk OCR Import) 기능은 사용자가 결제 문자 스크린샷이나 구독 앱 화면을 여러 장 선택하여 한 번에 구독 정보를 추출하고 등록할 수 있도록 하는 기능입니다.

이 기능의 핵심 가치는 다음과 같습니다:

1. **프라이버시 우선**: 계좌 연동 없이 안전하게 구독 관리
2. **빠른 온보딩**: 1분 안에 여러 구독을 한 번에 등록
3. **사용자 제어**: 자동 인식 결과를 검토하고 수정할 수 있는 권한

현재 앱에는 단일 이미지 OCR 기능이 구현되어 있으며, 이를 확장하여 다중 이미지 배치 처리와 리뷰 워크플로우를 추가합니다.

## Glossary

- **시스템(System)**: SubHub 모바일 애플리케이션
- **사용자(User)**: SubHub 앱을 사용하는 최종 사용자
- **OCR(Optical Character Recognition)**: 이미지에서 텍스트를 추출하는 기술
- **배치 처리(Batch Processing)**: 여러 이미지를 순차적 또는 병렬로 처리하는 방식
- **리뷰 화면(Review Screen)**: OCR 결과를 확인하고 수정할 수 있는 화면
- **갤러리(Gallery)**: 디바이스의 사진 라이브러리
- **스크린샷(Screenshot)**: 결제 문자나 구독 앱 화면을 캡처한 이미지

## Requirements

### Requirement 1: 프라이버시 중심 온보딩 안내

**User Story:** As a new user, I want to understand that my financial data is safe, so that I feel confident using the bulk import feature.

#### Acceptance Criteria

1. WHEN 사용자가 홈 화면의 플로팅 액션 버튼(+)을 탭 THEN 시스템 SHALL 바텀 시트를 표시하고 "스크린샷으로 가져오기 (권장)", "사진 촬영", "직접 입력" 옵션을 제공
2. WHEN 사용자가 "스크린샷으로 가져오기" 옵션을 선택 THEN 시스템 SHALL 프라이버시 안내 화면으로 네비게이션
3. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL "계좌 연동 없이 안전하게" 타이틀을 화면 상단에 표시
4. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL "결제 문자나 내역을 캡처해서 올려주세요.\n금융 정보는 저장되지 않고 오직 구독 정보만 분석합니다." 서브타이틀을 타이틀 아래에 표시
5. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL 자물쇠 아이콘 또는 방패 아이콘을 서브타이틀 위에 표시
6. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL "스크린샷 불러오기 (여러 장 가능)" 액션 버튼을 화면 하단에 표시
7. WHEN 사용자가 "스크린샷 불러오기" 버튼을 탭 THEN 시스템 SHALL 갤러리 이미지 선택 화면으로 이동

### Requirement 2: 다중 이미지 선택

**User Story:** As a user, I want to select multiple screenshots at once, so that I can quickly import all my subscriptions without repeating the process.

#### Acceptance Criteria

1. WHEN 사용자가 "스크린샷 불러오기" 버튼을 탭 THEN 시스템 SHALL `expo-image-picker`의 `launchImageLibraryAsync` 함수를 `allowsMultipleSelection: true` 옵션으로 호출
2. WHEN 이미지 선택 화면이 표시 THEN 시스템 SHALL 사용자가 최대 10장의 이미지를 선택할 수 있도록 허용
3. IF 사용자가 10장을 초과하여 선택 시도 THEN 시스템 SHALL "최대 10장까지 선택 가능합니다" 토스트 메시지를 3초간 표시하고 선택을 제한
4. WHEN 사용자가 이미지 선택을 완료하고 확인 THEN 시스템 SHALL 선택된 이미지 URI 배열을 반환
5. IF 사용자가 이미지를 선택하지 않고 취소 THEN 시스템 SHALL 프라이버시 안내 화면으로 복귀
6. WHEN 이미지 선택이 완료 THEN 시스템 SHALL 배치 OCR 처리 단계로 진행

### Requirement 3: 배치 OCR 처리

**User Story:** As a user, I want the app to process multiple images efficiently, so that I can see the results quickly without the app crashing.

#### Acceptance Criteria

1. WHEN 이미지 선택이 완료 THEN 시스템 SHALL 전체 화면 로딩 오버레이를 표시하고 "이미지 분석 중..." 메시지를 표시
2. WHEN 배치 OCR 처리가 시작 THEN 시스템 SHALL 선택된 이미지들을 순차적으로 처리 (메모리 관리를 위해 병렬 처리 제한)
3. WHEN 각 이미지가 처리 중 THEN 시스템 SHALL 진행 상태를 "3 / 5 분석 중..." 형식으로 업데이트하여 표시
4. WHEN 각 이미지에 대해 OCR 처리 THEN 시스템 SHALL ML Kit Text Recognition API를 사용하여 텍스트를 추출
5. WHEN 각 이미지에서 텍스트 추출 완료 THEN 시스템 SHALL 구독 정보 파싱 로직을 실행하여 서비스 이름과 금액을 식별
6. IF 특정 이미지에서 OCR이 실패하거나 구독 정보를 찾을 수 없음 THEN 시스템 SHALL 해당 이미지를 "인식 실패" 항목으로 표시하고 다음 이미지 처리 계속
7. WHEN 모든 이미지 처리가 완료 THEN 시스템 SHALL 파싱된 결과 배열을 리뷰 화면으로 전달
8. IF 배치 처리 중 시스템 오류 발생 THEN 시스템 SHALL "일부 이미지 처리에 실패했습니다" 토스트 메시지를 표시하고 성공한 결과만 리뷰 화면으로 전달
9. WHEN 배치 처리가 30초 이상 소요 THEN 시스템 SHALL "처리 시간이 오래 걸리고 있습니다. 잠시만 기다려주세요..." 추가 메시지를 표시

### Requirement 4: 리뷰 및 확인 화면

**User Story:** As a user, I want to review all recognized subscriptions before saving, so that I can fix any errors and ensure accuracy.

#### Acceptance Criteria

1. WHEN 배치 OCR 처리가 완료 THEN 시스템 SHALL 리뷰 화면으로 네비게이션
2. WHEN 리뷰 화면이 표시 THEN 시스템 SHALL "구독 확인" 타이틀을 화면 상단에 표시
3. WHEN 리뷰 화면이 표시 THEN 시스템 SHALL 인식된 구독 항목들을 스크롤 가능한 리스트로 표시
4. WHEN 각 구독 항목이 표시 THEN 시스템 SHALL 서비스 이름, 금액, 편집 버튼, 삭제 버튼을 포함
5. IF 인식 실패 항목이 있음 THEN 시스템 SHALL "인식 실패" 라벨과 함께 "직접 입력" 버튼을 표시
6. WHEN 사용자가 특정 항목의 편집 버튼을 탭 THEN 시스템 SHALL 해당 항목의 서비스 이름과 금액을 수정할 수 있는 인라인 편집 모드 또는 모달을 표시
7. WHEN 사용자가 항목 수정을 완료하고 저장 THEN 시스템 SHALL 리스트에서 해당 항목의 정보를 업데이트
8. WHEN 사용자가 특정 항목의 삭제 버튼을 탭 THEN 시스템 SHALL 확인 다이얼로그 없이 즉시 리스트에서 해당 항목을 제거
9. WHEN 사용자가 "인식 실패" 항목의 "직접 입력" 버튼을 탭 THEN 시스템 SHALL 빈 입력 폼을 표시하여 수동으로 구독 정보를 입력할 수 있도록 허용
10. WHEN 리뷰 화면 하단에 "모두 저장" 버튼이 표시 THEN 시스템 SHALL 현재 리스트에 있는 유효한 항목 개수를 버튼 텍스트에 포함 (예: "3개 구독 저장하기")
11. IF 리스트가 비어있음 (모든 항목 삭제 또는 인식 실패) THEN 시스템 SHALL "인식된 구독이 없습니다" 빈 상태 메시지를 표시하고 "직접 입력하기" 버튼을 제공
12. WHEN 사용자가 리뷰 화면에서 뒤로가기 버튼을 탭 THEN 시스템 SHALL "작업을 취소하시겠습니까?" 확인 다이얼로그를 표시

### Requirement 5: 대량 저장 및 완료

**User Story:** As a user, I want to save all reviewed subscriptions at once, so that I can complete the onboarding process quickly.

#### Acceptance Criteria

1. WHEN 사용자가 "모두 저장" 버튼을 탭 THEN 시스템 SHALL 리스트의 모든 항목에 대해 유효성 검증을 수행
2. IF 서비스 이름이 비어있거나 금액이 0 이하인 항목이 있음 THEN 시스템 SHALL 해당 항목을 빨간색으로 강조 표시하고 "일부 항목에 오류가 있습니다" 토스트 메시지를 표시
3. WHEN 모든 항목이 유효함 THEN 시스템 SHALL 로딩 인디케이터를 표시하고 "저장 중..." 메시지를 표시
4. WHEN 저장이 진행 중 THEN 시스템 SHALL 각 구독 정보를 Supabase 데이터베이스에 순차적으로 저장
5. WHEN 저장 중 진행 상태 업데이트 THEN 시스템 SHALL "2 / 5 저장 중..." 형식으로 진행률을 표시
6. WHEN 모든 구독이 성공적으로 저장 THEN 시스템 SHALL "5개 구독이 추가되었습니다" 성공 토스트 메시지를 2초간 표시
7. WHEN 저장이 완료 THEN 시스템 SHALL 홈 화면으로 네비게이션하고 구독 목록을 새로고침
8. IF 일부 항목 저장 실패 THEN 시스템 SHALL "3개 구독이 추가되었습니다 (2개 실패)" 토스트 메시지를 표시하고 실패한 항목은 리뷰 화면에 유지
9. IF 모든 항목 저장 실패 THEN 시스템 SHALL "저장에 실패했습니다. 네트워크를 확인해주세요" 토스트 메시지를 표시하고 리뷰 화면 유지
10. WHEN 저장 중 사용자가 뒤로가기 시도 THEN 시스템 SHALL 저장 작업을 취소하지 않고 완료될 때까지 대기

### Requirement 6: UI 계층 구조 및 진입점

**User Story:** As a user, I want to easily access the bulk import feature from the home screen, so that I can start adding subscriptions quickly.

#### Acceptance Criteria

1. WHEN 홈 화면이 표시 THEN 시스템 SHALL 플로팅 액션 버튼(+)을 화면 우측 하단에 표시
2. WHEN 사용자가 플로팅 액션 버튼을 탭 THEN 시스템 SHALL 바텀 시트를 화면 하단에서 슬라이드 업 애니메이션으로 표시
3. WHEN 바텀 시트가 표시 THEN 시스템 SHALL "구독 추가 방법" 타이틀을 상단에 표시
4. WHEN 바텀 시트가 표시 THEN 시스템 SHALL 세 가지 옵션을 카드 형태로 표시: "스크린샷으로 가져오기 (권장)", "사진 촬영", "직접 입력"
5. WHEN "스크린샷으로 가져오기" 옵션이 표시 THEN 시스템 SHALL "(권장)" 배지와 갤러리 아이콘을 함께 표시
6. WHEN 사용자가 "스크린샷으로 가져오기" 옵션을 탭 THEN 시스템 SHALL 바텀 시트를 닫고 프라이버시 안내 화면으로 네비게이션
7. WHEN 사용자가 "사진 촬영" 옵션을 탭 THEN 시스템 SHALL 기존 카메라 캡처 화면으로 네비게이션
8. WHEN 사용자가 "직접 입력" 옵션을 탭 THEN 시스템 SHALL 빈 구독 추가 폼 화면으로 네비게이션
9. WHEN 사용자가 바텀 시트 외부 영역을 탭 THEN 시스템 SHALL 바텀 시트를 닫고 홈 화면 유지

### Requirement 7: 성능 및 안정성

**User Story:** As a user, I want the bulk import feature to work smoothly without crashes, so that I can trust the app with my data.

#### Acceptance Criteria

1. WHEN 선택된 이미지 중 5MB 이상인 이미지가 있음 THEN 시스템 SHALL OCR 처리 전에 해당 이미지를 2MB 이하로 압축
2. WHEN 배치 OCR 처리가 진행 중 THEN 시스템 SHALL 한 번에 최대 2개의 이미지만 병렬 처리하여 메모리 사용량을 제한
3. WHEN 각 이미지 OCR 처리가 완료 THEN 시스템 SHALL 해당 이미지 데이터를 메모리에서 즉시 해제
4. IF 배치 처리 중 메모리 부족 경고 발생 THEN 시스템 SHALL 남은 이미지 처리를 중단하고 "메모리 부족으로 일부 이미지를 처리하지 못했습니다" 토스트 메시지를 표시
5. WHEN 배치 OCR 처리 시간이 이미지당 평균 3초 이내 THEN 시스템 SHALL 정상 동작으로 간주 (95 percentile 기준)
6. WHEN 사용자가 배치 처리 중 앱을 백그라운드로 전환 THEN 시스템 SHALL 처리를 일시 중지하고 포그라운드 복귀 시 재개
7. IF 배치 처리 중 앱이 크래시 THEN 시스템 SHALL 다음 실행 시 "이전 작업이 완료되지 않았습니다" 알림을 표시하지 않음 (임시 데이터 자동 삭제)

### Requirement 8: 사용자 경험 및 접근성

**User Story:** As a user, I want a smooth and intuitive experience throughout the bulk import process, so that I can complete the task without confusion.

#### Acceptance Criteria

1. WHEN 화면 전환이 발생 THEN 시스템 SHALL React Navigation의 기본 애니메이션을 사용하여 300ms 이내에 부드러운 전환 제공
2. WHEN 로딩 상태가 표시 THEN 시스템 SHALL 반투명 오버레이와 스피너 애니메이션을 중앙에 표시
3. WHEN 토스트 메시지가 표시 THEN 시스템 SHALL 3초 후 자동으로 사라지도록 설정
4. WHEN 다크 모드가 활성화 THEN 시스템 SHALL 모든 새로운 화면과 컴포넌트에 `useColors()` 훅을 통해 다크 테마 색상을 적용
5. WHEN 리뷰 화면의 리스트가 5개 이상의 항목을 포함 THEN 시스템 SHALL 스크롤 가능한 리스트로 표시하고 현재 스크롤 위치를 유지
6. WHEN 사용자가 편집 또는 삭제 버튼을 탭 THEN 시스템 SHALL 햅틱 피드백을 제공 (iOS의 경우 `UIImpactFeedbackGenerator`)
7. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL 자물쇠 아이콘에 페이드 인 애니메이션을 적용하여 신뢰감 강조
8. WHEN 리뷰 화면에서 항목을 삭제 THEN 시스템 SHALL 슬라이드 아웃 애니메이션을 적용하여 부드러운 제거 효과 제공

### Requirement 9: 다국어 지원

**User Story:** As a user, I want the bulk import feature to support multiple languages, so that I can use the app in my preferred language.

#### Acceptance Criteria

1. WHEN 시스템이 새로운 UI 텍스트를 표시 THEN 시스템 SHALL `useTranslation()` 훅을 사용하여 현재 선택된 언어로 텍스트를 표시
2. WHEN 프라이버시 안내 화면이 표시 THEN 시스템 SHALL 한국어, 영어, 일본어로 번역된 타이틀과 서브타이틀을 제공
3. WHEN 리뷰 화면의 버튼 텍스트가 표시 THEN 시스템 SHALL 언어별로 적절한 복수형 처리를 적용 (예: 한국어 "3개 구독", 영어 "3 subscriptions")
4. WHEN 토스트 메시지가 표시 THEN 시스템 SHALL 모든 메시지를 번역 파일(`locales/*.json`)에서 가져와 표시
5. WHEN 사용자가 앱 설정에서 언어를 변경 THEN 시스템 SHALL 모든 화면의 텍스트를 즉시 업데이트

### Requirement 10: 오류 처리 및 복구

**User Story:** As a user, I want clear error messages and recovery options when something goes wrong, so that I can continue using the app without frustration.

#### Acceptance Criteria

1. IF 갤러리 접근 권한이 거부됨 THEN 시스템 SHALL "사진 접근 권한이 필요합니다. 설정에서 권한을 허용해주세요" 알림 다이얼로그를 표시하고 설정 앱으로 이동하는 버튼을 제공
2. IF 배치 OCR 처리 중 네트워크 오류 발생 THEN 시스템 SHALL "네트워크 연결을 확인해주세요" 토스트 메시지를 표시하고 처리를 중단
3. IF 리뷰 화면에서 저장 중 Supabase 오류 발생 THEN 시스템 SHALL "저장에 실패했습니다. 다시 시도해주세요" 토스트 메시지를 표시하고 "다시 시도" 버튼을 제공
4. WHEN 사용자가 "다시 시도" 버튼을 탭 THEN 시스템 SHALL 실패한 항목만 다시 저장 시도
5. IF 프라이버시 안내 화면에서 뒤로가기 THEN 시스템 SHALL 바텀 시트 또는 홈 화면으로 복귀
6. IF 리뷰 화면에서 취소 확인 다이얼로그에서 "예"를 선택 THEN 시스템 SHALL 모든 임시 데이터를 삭제하고 홈 화면으로 복귀
7. WHEN 시스템 오류가 발생 THEN 시스템 SHALL 오류 로그를 기록하고 사용자에게는 간결한 메시지만 표시
