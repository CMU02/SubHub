# Requirements Document

## Introduction

SubHub 앱에 구독 서비스의 결제일 기반 알림 기능을 구현합니다. 사용자가 등록한 구독의 매월 결제 날짜를 추적하여 결제일 전에 푸시 알림을 보내고, 알림 내역을 로컬에 저장하여 관리할 수 있도록 합니다.

## Glossary

- **Notification System**: expo-notifications를 사용한 로컬 푸시 알림 시스템
- **Payment Date**: 구독 서비스의 매월 결제일 (1-31일)
- **Notification Schedule**: 알림이 발송되도록 예약된 스케줄
- **Notification History**: 발송된 알림의 기록
- **AsyncStorage**: React Native의 로컬 키-값 저장소
- **Notification Permission**: 사용자의 알림 권한 설정
- **Notification Identifier**: 예약된 알림을 식별하는 고유 ID

## Requirements

### Requirement 1: 알림 권한 요청

**User Story:** As a user, I want to grant notification permissions, so that I can receive payment reminders for my subscriptions.

#### Acceptance Criteria

1. WHEN 앱이 처음 실행되면 THEN Notification System SHALL 사용자에게 알림 권한을 요청
2. WHEN 사용자가 알림 권한을 거부하면 THEN Notification System SHALL 설정 화면으로 이동할 수 있는 안내 메시지를 표시
3. WHEN 사용자가 알림 권한을 허용하면 THEN Notification System SHALL AsyncStorage에 권한 상태를 저장
4. WHEN 사용자가 설정 화면에 접근하면 THEN Notification System SHALL 현재 알림 권한 상태를 표시
5. WHEN 알림 권한이 없는 상태에서 구독을 추가하면 THEN Notification System SHALL 알림 권한 요청 다이얼로그를 표시

### Requirement 2: 결제일 기반 알림 스케줄링

**User Story:** As a user, I want to receive notifications before my subscription payment dates, so that I can prepare for upcoming charges.

#### Acceptance Criteria

1. WHEN 사용자가 결제일이 포함된 구독을 추가하면 THEN Notification System SHALL 결제일 1일 전 오전 9시에 알림을 예약
2. WHEN 구독의 결제일이 수정되면 THEN Notification System SHALL 기존 알림을 취소하고 새로운 알림을 예약
3. WHEN 구독이 삭제되면 THEN Notification System SHALL 해당 구독의 모든 예약된 알림을 취소
4. WHEN 결제일이 없는 구독이 추가되면 THEN Notification System SHALL 알림을 예약하지 않음
5. WHEN 현재 날짜가 결제일 1일 전이면 THEN Notification System SHALL 즉시 알림을 발송하고 다음 달 알림을 예약
6. WHEN 결제일이 31일이고 해당 월이 31일이 없으면 THEN Notification System SHALL 해당 월의 마지막 날에 알림을 발송

### Requirement 3: 알림 내용 구성

**User Story:** As a user, I want to receive clear and informative notifications, so that I know which subscription is due for payment.

#### Acceptance Criteria

1. WHEN 알림이 발송되면 THEN Notification System SHALL 알림 제목에 "구독 결제 알림"을 표시
2. WHEN 알림이 발송되면 THEN Notification System SHALL 알림 본문에 서비스명, 결제 금액, 결제일을 포함
3. WHEN 알림이 발송되면 THEN Notification System SHALL 알림에 구독 서비스 아이콘 또는 기본 아이콘을 표시
4. WHEN 사용자가 알림을 탭하면 THEN Notification System SHALL 앱을 열고 Home 화면으로 이동
5. WHEN 여러 구독의 결제일이 같은 날이면 THEN Notification System SHALL 각 구독에 대해 개별 알림을 발송

### Requirement 4: 알림 내역 저장

**User Story:** As a user, I want to view my notification history, so that I can track which payment reminders I have received.

#### Acceptance Criteria

1. WHEN 알림이 발송되면 THEN Notification System SHALL 알림 정보를 AsyncStorage에 저장
2. WHEN 알림 내역이 저장되면 THEN Notification System SHALL 구독 ID, 서비스명, 결제 금액, 발송 시간, 읽음 상태를 포함
3. WHEN 사용자가 알림 목록 화면에 접근하면 THEN Notification System SHALL 최근 30일 이내의 알림 내역을 표시
4. WHEN 알림 내역이 30일을 초과하면 THEN Notification System SHALL 자동으로 오래된 알림을 삭제
5. WHEN 사용자가 알림을 탭하면 THEN Notification System SHALL 해당 알림의 읽음 상태를 true로 업데이트

### Requirement 5: 알림 내역 관리

**User Story:** As a user, I want to manage my notification history, so that I can keep my notification list organized.

#### Acceptance Criteria

1. WHEN 사용자가 알림 목록 화면에 접근하면 THEN Notification System SHALL 읽지 않은 알림과 읽은 알림을 구분하여 표시
2. WHEN 사용자가 개별 알림을 스와이프하면 THEN Notification System SHALL 삭제 버튼을 표시
3. WHEN 사용자가 알림 삭제 버튼을 누르면 THEN Notification System SHALL 1초 이내에 AsyncStorage에서 해당 알림을 삭제
4. WHEN 사용자가 "모두 읽음" 버튼을 누르면 THEN Notification System SHALL 모든 알림의 읽음 상태를 true로 업데이트
5. WHEN 사용자가 "모두 삭제" 버튼을 누르면 THEN Notification System SHALL 확인 다이얼로그를 표시하고 승인 시 모든 알림을 삭제

### Requirement 6: 알림 스케줄 동기화

**User Story:** As a developer, I want to ensure notification schedules are synchronized with subscription data, so that users receive accurate payment reminders.

#### Acceptance Criteria

1. WHEN 앱이 시작되면 THEN Notification System SHALL 모든 구독의 알림 스케줄을 확인하고 누락된 알림을 재예약
2. WHEN 구독 목록이 변경되면 THEN Notification System SHALL 알림 스케줄을 동기화
3. WHEN 예약된 알림이 시스템에 의해 취소되면 THEN Notification System SHALL 다음 앱 실행 시 알림을 재예약
4. WHEN 사용자가 구독 목록을 새로고침하면 THEN Notification System SHALL 알림 스케줄을 검증하고 필요 시 재예약
5. WHEN 알림 스케줄 동기화가 실패하면 THEN Notification System SHALL 오류를 로그에 기록하고 다음 실행 시 재시도

### Requirement 7: 알림 설정

**User Story:** As a user, I want to customize notification settings, so that I can control when and how I receive payment reminders.

#### Acceptance Criteria

1. WHEN 사용자가 설정 화면에 접근하면 THEN Notification System SHALL 알림 활성화/비활성화 토글을 표시
2. WHEN 사용자가 알림을 비활성화하면 THEN Notification System SHALL 모든 예약된 알림을 취소하고 설정을 AsyncStorage에 저장
3. WHEN 사용자가 알림을 다시 활성화하면 THEN Notification System SHALL 모든 구독에 대해 알림을 재예약
4. WHEN 사용자가 알림 시간을 변경하면 THEN Notification System SHALL 모든 알림 스케줄을 새로운 시간으로 업데이트
5. WHEN 사용자가 알림 전송 시점을 변경하면 THEN Notification System SHALL 설정을 AsyncStorage에 저장하고 알림을 재예약

### Requirement 8: 알림 배지 관리

**User Story:** As a user, I want to see a badge count on the app icon, so that I know how many unread notifications I have.

#### Acceptance Criteria

1. WHEN 새로운 알림이 발송되면 THEN Notification System SHALL 앱 아이콘의 배지 카운트를 1 증가
2. WHEN 사용자가 알림을 읽음으로 표시하면 THEN Notification System SHALL 배지 카운트를 1 감소
3. WHEN 사용자가 "모두 읽음"을 실행하면 THEN Notification System SHALL 배지 카운트를 0으로 설정
4. WHEN 사용자가 앱을 열면 THEN Notification System SHALL 배지 카운트를 현재 읽지 않은 알림 수로 업데이트
5. WHEN 배지 카운트가 0이면 THEN Notification System SHALL 앱 아이콘에서 배지를 제거

## Non-Functional Requirements

### Performance

- 알림 스케줄링은 1초 이내에 완료되어야 합니다
- 알림 내역 조회는 500ms 이내에 완료되어야 합니다
- 알림 삭제는 1초 이내에 완료되어야 합니다
- 앱 시작 시 알림 동기화는 3초 이내에 완료되어야 합니다

### Reliability

- 알림은 예약된 시간에 정확하게 발송되어야 합니다 (±5분 오차 허용)
- 알림 내역은 앱 재시작 후에도 유지되어야 합니다
- 시스템 재부팅 후에도 알림 스케줄이 유지되어야 합니다

### Usability

- 모든 알림 관련 메시지는 한국어로 표시되어야 합니다
- 알림 권한 요청은 사용자에게 명확한 이유를 제공해야 합니다
- 알림 설정은 직관적이고 이해하기 쉬워야 합니다

### Compatibility

- iOS 13.0 이상에서 동작해야 합니다
- Android API 레벨 21 이상에서 동작해야 합니다
- Expo SDK 54와 호환되어야 합니다
- expo-notifications 0.32.12와 호환되어야 합니다

### Data Management

- 알림 내역은 최대 30일간 보관되어야 합니다
- AsyncStorage 사용량은 5MB를 초과하지 않아야 합니다
- 알림 데이터는 JSON 형식으로 저장되어야 합니다
