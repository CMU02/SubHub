# Design Document

## Overview

이 문서는 SubHub 앱의 구독 결제 알림 기능 설계를 정의합니다. expo-notifications를 사용하여 로컬 푸시 알림을 구현하고, AsyncStorage를 통해 알림 내역과 설정을 관리합니다.

### Technology Stack

- **Notification**: expo-notifications 0.32.12
- **Local Storage**: AsyncStorage 2.2.0
- **Date Calculation**: JavaScript Date API
- **State Management**: React Context API
- **Platform**: iOS 13.0+, Android API 21+

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Native App                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Notification │  │  Notification│  │   Settings   │      │
│  │    List      │  │   Service    │  │   Screen     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│  ┌──────▼──────────────────▼──────────────────▼───────┐    │
│  │         NotificationContext & Manager               │    │
│  └──────┬──────────────────┬──────────────────┬───────┘    │
│         │                  │                  │              │
└─────────┼──────────────────┼──────────────────┼──────────────┘
          │                  │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│              expo-notifications & AsyncStorage               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Schedule    │  │  Notification│  │  AsyncStorage│      │
│  │  Manager     │  │  Handler     │  │  Manager     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. NotificationService (NEW)

알림 스케줄링, 발송, 관리를 담당하는 서비스 레이어입니다.

#### Interface

```typescript
interface NotificationService {
  // 권한 관리
  requestPermissions(): Promise<PermissionResponse>;
  checkPermissions(): Promise<PermissionStatus>;

  // 알림 스케줄링
  schedulePaymentNotification(subscription: Subscription): Promise<string>;
  cancelNotification(notificationId: string): Promise<void>;
  cancelAllNotifications(): Promise<void>;
  rescheduleAllNotifications(subscriptions: Subscription[]): Promise<void>;

  // 알림 내역 관리
  saveNotificationHistory(notification: NotificationHistory): Promise<void>;
  getNotificationHistory(): Promise<NotificationHistory[]>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(): Promise<void>;
  deleteNotification(notificationId: string): Promise<void>;
  deleteAllNotifications(): Promise<void>;
  cleanupOldNotifications(): Promise<void>;

  // 배지 관리
  updateBadgeCount(): Promise<void>;
  clearBadge(): Promise<void>;
}

interface PermissionResponse {
  granted: boolean;
  canAskAgain: boolean;
}

interface PermissionStatus {
  status: "granted" | "denied" | "undetermined";
}

interface NotificationHistory {
  id: string;
  subscriptionId: string;
  serviceName: string;
  price: number;
  currency: string;
  paymentDate: number;
  sentAt: string; // ISO 8601
  isRead: boolean;
}
```

### 2. NotificationContext (NEW)

알림 상태를 전역적으로 관리하는 Context Provider입니다.

#### Interface

```typescript
interface NotificationContextType {
  // 상태
  notifications: NotificationHistory[];
  unreadCount: number;
  isEnabled: boolean;
  notificationTime: number; // 알림 시간 (0-23)
  daysBeforePayment: number; // 결제일 며칠 전 알림 (기본: 1)

  // 권한
  hasPermission: boolean;
  requestPermission: () => Promise<boolean>;

  // 알림 관리
  loadNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;

  // 설정
  toggleNotifications: (enabled: boolean) => Promise<void>;
  setNotificationTime: (hour: number) => Promise<void>;
  setDaysBeforePayment: (days: number) => Promise<void>;

  // 동기화
  syncNotifications: (subscriptions: Subscription[]) => Promise<void>;
}
```

### 3. NotificationListScreen (NEW)

알림 내역을 표시하는 화면 컴포넌트입니다.

#### UI Components

- 알림 목록 (FlatList)
- 읽지 않은 알림 배지
- 스와이프 삭제 액션
- "모두 읽음" 버튼
- "모두 삭제" 버튼
- 빈 상태 메시지

#### State Management

```typescript
interface NotificationListScreenState {
  notifications: NotificationHistory[];
  loading: boolean;
  refreshing: boolean;
}
```

### 4. NotificationSettingsSection (NEW)

설정 화면에 추가될 알림 설정 섹션입니다.

#### UI Components

- 알림 활성화/비활성화 토글
- 알림 시간 선택 (Picker)
- 알림 전송 시점 선택 (1-7일 전)
- 권한 상태 표시
- 설정 앱으로 이동 버튼

## Data Models

### AsyncStorage Schema

#### 1. Notification History

```typescript
// Key: @subhub_notification_history
interface StoredNotificationHistory {
  notifications: NotificationHistory[];
  lastCleanup: string; // ISO 8601
}
```

#### 2. Notification Settings

```typescript
// Key: @subhub_notification_settings
interface NotificationSettings {
  isEnabled: boolean;
  notificationTime: number; // 0-23 (hour)
  daysBeforePayment: number; // 1-7
  hasPermission: boolean;
  lastPermissionCheck: string; // ISO 8601
}
```

#### 3. Notification Identifiers

```typescript
// Key: @subhub_notification_ids
interface NotificationIdentifiers {
  [subscriptionId: string]: string; // notification identifier
}
```

## Notification Scheduling Logic

### Payment Date Calculation

```typescript
/**
 * 다음 결제일 계산
 * @param paymentDate 결제일 (1-31)
 * @param daysBeforePayment 결제일 며칠 전 알림
 * @returns 알림 발송 날짜
 */
function calculateNextNotificationDate(
  paymentDate: number,
  daysBeforePayment: number
): Date {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  // 이번 달 결제일
  let targetMonth = currentMonth;
  let targetYear = currentYear;

  // 결제일이 이번 달에 없는 경우 (예: 31일이 없는 달)
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const actualPaymentDate = Math.min(paymentDate, lastDayOfMonth);

  // 알림 발송일 계산
  const notificationDate = actualPaymentDate - daysBeforePayment;

  // 이미 지난 경우 다음 달로
  if (currentDay >= notificationDate) {
    targetMonth += 1;
    if (targetMonth > 11) {
      targetMonth = 0;
      targetYear += 1;
    }
  }

  // 다음 달의 실제 결제일 재계산
  const nextLastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const nextActualPaymentDate = Math.min(paymentDate, nextLastDay);
  const nextNotificationDate = nextActualPaymentDate - daysBeforePayment;

  return new Date(targetYear, targetMonth, nextNotificationDate);
}
```

### Notification Scheduling Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant NotificationService
    participant ExpoNotifications
    participant AsyncStorage

    User->>App: 구독 추가/수정
    App->>NotificationService: schedulePaymentNotification(subscription)
    NotificationService->>NotificationService: calculateNextNotificationDate()
    NotificationService->>ExpoNotifications: scheduleNotificationAsync()
    ExpoNotifications-->>NotificationService: notificationId
    NotificationService->>AsyncStorage: 알림 ID 저장
    NotificationService-->>App: Success

    Note over ExpoNotifications: 예약된 시간에 알림 발송

    ExpoNotifications->>App: 알림 수신
    App->>NotificationService: saveNotificationHistory()
    NotificationService->>AsyncStorage: 알림 내역 저장
    NotificationService->>NotificationService: updateBadgeCount()
    NotificationService->>NotificationService: schedulePaymentNotification() (다음 달)
```

## Notification Content

### Notification Format

```typescript
interface NotificationContent {
  title: string;
  body: string;
  data: {
    subscriptionId: string;
    serviceName: string;
    price: number;
    currency: string;
    paymentDate: number;
    type: "payment_reminder";
  };
  sound: boolean;
  badge: number;
  priority: "high" | "default";
}

// 예시
const notification: NotificationContent = {
  title: "구독 결제 알림",
  body: "Netflix 구독료 17,000원이 내일(15일) 결제됩니다.",
  data: {
    subscriptionId: "sub-123",
    serviceName: "Netflix",
    price: 17000,
    currency: "KRW",
    paymentDate: 15,
    type: "payment_reminder",
  },
  sound: true,
  badge: 1,
  priority: "high",
};
```

## Error Handling

### Error Types and Messages

#### Notification Errors

| Error Code               | 한국어 메시지                                          | 처리 방법                  |
| ------------------------ | ------------------------------------------------------ | -------------------------- |
| `permission_denied`      | "알림 권한이 필요합니다. 설정에서 권한을 허용해주세요" | 설정 앱으로 이동 버튼 제공 |
| `scheduling_failed`      | "알림 예약에 실패했습니다. 다시 시도해주세요"          | 재시도 버튼 제공           |
| `notification_not_found` | "알림을 찾을 수 없습니다"                              | 목록 새로고침              |
| `storage_error`          | "알림 저장에 실패했습니다"                             | 재시도 버튼 제공           |
| `invalid_date`           | "유효하지 않은 결제일입니다"                           | 구독 정보 확인 요청        |

### Error Handling Strategy

```typescript
const handleNotificationError = (error: any): string => {
  if (error?.code === "E_NOTIFICATIONS_PERMISSION_DENIED") {
    return "알림 권한이 필요합니다. 설정에서 권한을 허용해주세요";
  }

  if (error?.message?.includes("schedule")) {
    return "알림 예약에 실패했습니다. 다시 시도해주세요";
  }

  return "알림 처리 중 오류가 발생했습니다";
};
```

## Testing Strategy

### Unit Tests

#### NotificationService Tests

- `schedulePaymentNotification()` 메서드가 올바른 날짜에 알림을 예약하는지 검증
- `calculateNextNotificationDate()` 함수가 다양한 결제일에 대해 정확한 날짜를 계산하는지 검증
- `saveNotificationHistory()` 메서드가 알림 내역을 올바르게 저장하는지 검증
- `cleanupOldNotifications()` 메서드가 30일 이상 된 알림을 삭제하는지 검증

#### Date Calculation Tests

- 결제일이 31일인 경우 (2월, 4월, 6월 등)
- 결제일이 이미 지난 경우
- 결제일이 오늘인 경우
- 결제일이 내일인 경우
- 윤년 처리 (2월 29일)

### Integration Tests

#### Notification Flow Tests

- 구독 추가 → 알림 예약 → 알림 발송 → 내역 저장 전체 플로우 테스트
- 구독 수정 → 기존 알림 취소 → 새 알림 예약 플로우 테스트
- 구독 삭제 → 알림 취소 플로우 테스트

#### Permission Tests

- 권한 요청 → 허용 → 알림 예약 플로우 테스트
- 권한 요청 → 거부 → 안내 메시지 표시 플로우 테스트

## Performance Optimization

### 1. Batch Operations

여러 구독의 알림을 한 번에 예약하여 성능 향상:

```typescript
async function scheduleMultipleNotifications(
  subscriptions: Subscription[]
): Promise<void> {
  const schedulePromises = subscriptions
    .filter((sub) => sub.paymentDate)
    .map((sub) => schedulePaymentNotification(sub));

  await Promise.all(schedulePromises);
}
```

### 2. Lazy Loading

알림 내역을 페이지네이션으로 로드:

```typescript
async function loadNotifications(
  page: number = 1,
  pageSize: number = 20
): Promise<NotificationHistory[]> {
  const allNotifications = await getNotificationHistory();
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return allNotifications.slice(start, end);
}
```

### 3. Caching

알림 설정을 메모리에 캐싱하여 반복적인 AsyncStorage 접근 최소화:

```typescript
let cachedSettings: NotificationSettings | null = null;

async function getSettings(): Promise<NotificationSettings> {
  if (cachedSettings) {
    return cachedSettings;
  }

  cachedSettings = await loadSettingsFromStorage();
  return cachedSettings;
}
```

## Security Considerations

### 1. Data Validation

알림 데이터 검증:

```typescript
function validateNotificationData(data: any): boolean {
  return (
    typeof data.subscriptionId === "string" &&
    typeof data.serviceName === "string" &&
    typeof data.price === "number" &&
    typeof data.paymentDate === "number" &&
    data.paymentDate >= 1 &&
    data.paymentDate <= 31
  );
}
```

### 2. Permission Handling

권한 상태를 주기적으로 확인하여 변경 감지:

```typescript
async function checkPermissionStatus(): Promise<void> {
  const { status } = await Notifications.getPermissionsAsync();

  if (status !== "granted") {
    // 권한이 취소된 경우 모든 알림 취소
    await cancelAllNotifications();
    await updateSettings({ hasPermission: false });
  }
}
```

### 3. Data Privacy

알림 내역에 민감한 정보 최소화:

- 결제 수단 정보는 저장하지 않음
- 이미지 URL은 저장하지 않음
- 사용자 개인정보는 포함하지 않음

## Platform-Specific Considerations

### iOS

- Background notification handling
- Notification categories 설정
- Critical alerts (선택사항)
- Notification grouping

### Android

- Notification channels 생성
- Importance level 설정
- Notification icons
- Vibration patterns

## Future Enhancements

### Phase 2: 고급 기능 (향후 계획)

1. **스마트 알림**: 사용자의 앱 사용 패턴 분석하여 최적의 알림 시간 제안
2. **알림 스누즈**: 알림을 일시적으로 미루는 기능
3. **알림 그룹화**: 같은 날 여러 구독의 알림을 하나로 묶어서 표시
4. **알림 통계**: 월별/연도별 알림 발송 통계 및 차트
5. **커스텀 알림음**: 사용자가 알림음을 선택할 수 있는 기능
6. **위젯 지원**: 홈 화면 위젯에 다가오는 결제일 표시
7. **Apple Watch/Wear OS 지원**: 웨어러블 기기에서 알림 확인
