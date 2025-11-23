# Requirements Document

## Introduction

사용자가 홈 화면의 구독 카드를 탭하면 구독 상세 화면으로 이동하여 구독 정보를 확인하고, 수정할 수 있는 기능을 제공합니다. 이 기능은 사용자가 구독 정보를 최신 상태로 유지하고 관리할 수 있도록 돕습니다.

## Glossary

- **SubscriptionDetailScreen**: 구독 상세 정보를 표시하고 수정할 수 있는 화면 컴포넌트
- **Supabase**: 백엔드 데이터베이스 및 인증 서비스
- **RLS (Row Level Security)**: Supabase의 행 수준 보안 정책
- **i18n (Internationalization)**: 다국어 지원 시스템
- **Navigation Stack**: React Navigation의 화면 스택 관리 시스템

## Requirements

### Requirement 1: 구독 상세 화면 표시

**User Story:** As a user, I want to view detailed information about my subscription, so that I can review all the details at a glance.

#### Acceptance Criteria

1. WHEN 사용자가 홈 화면에서 구독 카드를 탭 THEN SubscriptionDetailScreen SHALL 1초 이내에 해당 구독의 상세 정보를 표시
2. WHEN SubscriptionDetailScreen이 로드 THEN SubscriptionDetailScreen SHALL 서비스 이름, 가격, 통화, 결제 주기, 결제일, 카테고리, 이미지를 표시
3. WHEN 구독 이미지가 존재 THEN SubscriptionDetailScreen SHALL 이미지를 64x64 픽셀 이상의 크기로 표시
4. WHEN 구독 이미지가 존재하지 않음 THEN SubscriptionDetailScreen SHALL 기본 플레이스홀더 이미지를 표시
5. WHEN 사용자가 뒤로가기 버튼을 탭 THEN SubscriptionDetailScreen SHALL 홈 화면으로 이동

### Requirement 2: 구독 정보 수정

**User Story:** As a user, I want to edit my subscription details, so that I can keep the information up to date.

#### Acceptance Criteria

1. WHEN 사용자가 수정 버튼을 탭 THEN SubscriptionDetailScreen SHALL 편집 모드로 전환하고 모든 필드를 입력 가능한 상태로 변경
2. WHEN 편집 모드에서 사용자가 서비스 이름을 수정 THEN SubscriptionDetailScreen SHALL 1자 이상 50자 이하의 텍스트만 허용
3. WHEN 편집 모드에서 사용자가 가격을 수정 THEN SubscriptionDetailScreen SHALL 0보다 큰 숫자만 허용
4. WHEN 편집 모드에서 사용자가 결제일을 수정 THEN SubscriptionDetailScreen SHALL 1부터 31 사이의 정수만 허용
5. WHEN 사용자가 저장 버튼을 탭하고 모든 필드가 유효 THEN SubscriptionDetailScreen SHALL 3초 이내에 Supabase에 업데이트를 완료하고 성공 메시지를 표시
6. WHEN 사용자가 취소 버튼을 탭 THEN SubscriptionDetailScreen SHALL 변경사항을 버리고 읽기 모드로 전환

### Requirement 3: 데이터베이스 업데이트

**User Story:** As a user, I want my subscription changes to be saved reliably, so that I don't lose my updates.

#### Acceptance Criteria

1. WHEN 사용자가 구독 정보를 수정하고 저장 THEN Supabase SHALL 3초 이내에 subscriptions 테이블의 해당 레코드를 업데이트
2. WHEN 데이터베이스 업데이트가 성공 THEN Supabase SHALL updated_at 필드를 현재 시간으로 자동 갱신
3. WHEN 데이터베이스 업데이트가 실패 THEN SubscriptionDetailScreen SHALL 사용자에게 오류 메시지를 표시하고 이전 값을 유지
4. WHEN 사용자가 다른 사용자의 구독을 수정 시도 THEN Supabase RLS SHALL 업데이트를 거부하고 권한 오류를 반환
5. WHEN 네트워크 연결이 끊긴 상태에서 저장 시도 THEN SubscriptionDetailScreen SHALL 네트워크 오류 메시지를 표시

### Requirement 4: 다국어 지원

**User Story:** As a user, I want the subscription detail screen to be displayed in my preferred language, so that I can understand all the information easily.

#### Acceptance Criteria

1. WHEN SubscriptionDetailScreen이 로드 THEN SubscriptionDetailScreen SHALL 현재 설정된 언어(한국어, 영어, 일본어)로 모든 UI 텍스트를 표시
2. WHEN 카테고리가 유효한 값(streaming, music, cloud, productivity, shopping, other) THEN SubscriptionDetailScreen SHALL 해당 카테고리의 번역된 텍스트를 표시
3. WHEN 결제 주기가 유효한 값(monthly, yearly, weekly, daily) THEN SubscriptionDetailScreen SHALL 해당 주기의 번역된 텍스트를 표시
4. WHEN 사용자가 언어를 변경 THEN SubscriptionDetailScreen SHALL 1초 이내에 새로운 언어로 모든 텍스트를 업데이트

### Requirement 5: 이미지 업데이트

**User Story:** As a user, I want to change the subscription image, so that I can personalize my subscription list.

#### Acceptance Criteria

1. WHEN 편집 모드에서 사용자가 이미지 영역을 탭 THEN SubscriptionDetailScreen SHALL 갤러리 선택 옵션을 표시
2. WHEN 사용자가 갤러리에서 이미지를 선택 THEN SubscriptionDetailScreen SHALL 선택한 이미지를 미리보기로 표시
3. WHEN 사용자가 저장 버튼을 탭하고 새 이미지가 선택됨 THEN SubscriptionDetailScreen SHALL Supabase Storage에 이미지를 업로드하고 URL을 데이터베이스에 저장
4. WHEN 이미지 업로드가 실패 THEN SubscriptionDetailScreen SHALL 오류 메시지를 표시하고 이전 이미지를 유지
5. WHEN 사용자가 이미지 제거 버튼을 탭 THEN SubscriptionDetailScreen SHALL 이미지를 null로 설정하고 플레이스홀더를 표시

### Requirement 6: UI/UX 일관성

**User Story:** As a user, I want the detail screen to match the app's design language, so that I have a consistent experience.

#### Acceptance Criteria

1. WHEN SubscriptionDetailScreen이 표시 THEN SubscriptionDetailScreen SHALL 현재 테마(라이트/다크)에 맞는 색상을 적용
2. WHEN 다크 모드가 활성화 THEN SubscriptionDetailScreen SHALL 배경색 #1C1C1E, 텍스트 색상을 테마에 맞게 표시
3. WHEN 라이트 모드가 활성화 THEN SubscriptionDetailScreen SHALL 배경색 #FFFFFF, 텍스트 색상을 테마에 맞게 표시
4. WHEN 입력 필드가 포커스 THEN SubscriptionDetailScreen SHALL 해당 필드에 시각적 피드백(테두리 색상 변경)을 제공
5. WHEN 저장 또는 취소 버튼을 탭 THEN SubscriptionDetailScreen SHALL 0.2초 이내에 시각적 피드백(opacity 변경)을 제공
