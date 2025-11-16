# Design Document

## Overview

구독 상세 화면(SubscriptionDetail)은 사용자가 선택한 구독의 모든 정보를 표시하고, 편집 모드로 전환하여 정보를 수정할 수 있는 기능을 제공합니다. 이 화면은 읽기 모드와 편집 모드 두 가지 상태를 가지며, 사용자 경험을 최적화하기 위해 기존 AddSubscription 화면과 유사한 UI 패턴을 따릅니다.

## Architecture

### 화면 구조

```
MainStack (React Navigation)
├── Home
│   └── SubscriptionCard (onPress) → SubscriptionDetail
└── SubscriptionDetail (새로 추가)
    ├── 읽기 모드 (기본)
    └── 편집 모드 (수정 버튼 클릭 시)
```

### 컴포넌트 계층

```
SubscriptionDetail
├── Header (네비게이션 헤더)
├── ScrollView (컨텐츠 영역)
│   ├── ImageSection (구독 이미지)
│   ├── BasicInfoSection (기본 정보)
│   │   ├── ServiceName
│   │   └── Category
│   ├── PricingSection (요금 정보)
│   │   ├── Price
│   │   └── Currency
│   └── PaymentSection (결제 정보)
│       ├── BillingCycle
│       ├── PaymentDate
│       └── PaymentMethod
├── ActionButtons (하단 버튼)
│   ├── EditButton (읽기 모드)
│   └── SaveButton + CancelButton (편집 모드)
└── Modals (선택 모달)
    ├── CategoryModal
    ├── CurrencyModal
    ├── BillingCycleModal
    └── PaymentMethodModal
```

## Components and Interfaces

### 1. SubscriptionDetail Screen

**파일 위치**: `screens/SubscriptionDetail.tsx`

**Props (Route Params)**:

```typescript
type SubscriptionDetailParams = {
  subscriptionId: string;
};
```

**State**:

```typescript
interface SubscriptionDetailState {
  // 원본 데이터 (취소 시 복원용)
  originalSubscription: Subscription | null;

  // 편집 중인 데이터
  serviceName: string;
  category: string;
  customCategory: string;
  price: string;
  currency: string;
  billingCycle: string;
  paymentDate: string;
  paymentMethod: string;
  selectedImage: string | null;
  imageFile: FileInfo | null;

  // UI 상태
  isEditMode: boolean;
  isLoading: boolean;
  isSaving: boolean;

  // 모달 상태
  showCategoryModal: boolean;
  showCurrencyModal: boolean;
  showBillingCycleModal: boolean;
  showPaymentMethodModal: boolean;
}
```

**주요 함수**:

```typescript
// 구독 정보 로드
const loadSubscription = async (id: string): Promise<void>

// 편집 모드 전환
const enterEditMode = (): void
const exitEditMode = (): void

// 저장 및 취소
const handleSave = async (): Promise<void>
const handleCancel = (): void

// 이미지 관리
const pickImage = async (): Promise<void>
const removeImage = (): void

// 유효성 검증
const validateForm = (): boolean
```

### 2. Navigation 업데이트

**파일 위치**: `navigations/MainStack.tsx`

**변경사항**:

```typescript
export type MainStackList = {
  Home: undefined;
  Settings: undefined;
  ChooseSubscriptionSource: undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number | string;
    currency?: string;
    parsedTexts?: string[];
  };
  SubscriptionDetail: {
    // 새로 추가
    subscriptionId: string;
  };
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
};
```

### 3. Home Screen 업데이트

**파일 위치**: `screens/Home.tsx`

**변경사항**:

```typescript
// SubscriptionCard의 onPress 핸들러 수정
const renderSubscriptionItem = ({ item }: { item: Subscription }) => {
  return (
    <SubscriptionCard
      subscription={item}
      onPress={() => {
        navigation.navigate("SubscriptionDetail", {
          subscriptionId: item.id,
        });
      }}
      onDelete={() => handleDeleteSubscription(item)}
    />
  );
};
```

### 4. Subscription Service 확장

**파일 위치**: `services/subscriptionService.ts`

**새로운 함수 추가**:

```typescript
/**
 * 특정 구독 정보 조회
 * @param id 구독 ID
 * @returns 구독 정보
 */
export const getSubscriptionById = async (
  id: string
): Promise<ServiceResponse<Subscription>>
```

## Data Models

### Subscription (기존)

```typescript
interface Subscription {
  id: string;
  userId: string;
  serviceName: string;
  category?: string;
  price: number;
  currency: string;
  billingCycle: string;
  paymentDate?: number;
  paymentMethod?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
```

### UpdateSubscriptionInput (기존)

```typescript
interface UpdateSubscriptionInput extends Partial<CreateSubscriptionInput> {}
```

## UI/UX Design

### 읽기 모드 (Read Mode)

**레이아웃**:

```
┌─────────────────────────────────┐
│  ← 구독 상세                     │  ← Header
├─────────────────────────────────┤
│                                 │
│  ┌─────────────────────────┐   │
│  │                         │   │  ← 이미지 (200px height)
│  │    Subscription Image   │   │
│  │                         │   │
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 기본 정보               │   │
│  │                         │   │
│  │ 서비스 이름: Netflix    │   │
│  │ 카테고리: 스트리밍      │   │
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 요금 정보               │   │
│  │                         │   │
│  │ 요금: 9,900            │   │
│  │ 통화: 원 (KRW)         │   │
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 결제 정보               │   │
│  │                         │   │
│  │ 결제 주기: 월간         │   │
│  │ 결제일: 매월 15일       │   │
│  │ 결제 수단: 신용카드     │   │
│  └─────────────────────────┘   │
│                                 │
├─────────────────────────────────┤
│  [ 구독 수정 ]                  │  ← 수정 버튼
└─────────────────────────────────┘
```

**특징**:

- 모든 필드는 읽기 전용으로 표시
- 섹션별로 카드 형태로 그룹화
- 하단에 "구독 수정" 버튼 배치
- AddSubscription과 동일한 섹션 구조 사용

### 편집 모드 (Edit Mode)

**레이아웃**:

```
┌─────────────────────────────────┐
│  ← 구독 수정                     │  ← Header
├─────────────────────────────────┤
│                                 │
│  ┌─────────────────────────┐   │
│  │    Subscription Image   │   │  ← 이미지 (탭 가능)
│  └─────────────────────────┘   │
│  [갤러리] [제거]                │  ← 이미지 버튼
│                                 │
│  ┌─────────────────────────┐   │
│  │ 기본 정보               │   │
│  │                         │   │
│  │ 서비스 이름             │   │
│  │ [Netflix_________]      │   │  ← 입력 필드
│  │                         │   │
│  │ 카테고리                │   │
│  │ [스트리밍 ▼]            │   │  ← 선택 필드
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 요금 정보               │   │
│  │                         │   │
│  │ 요금                    │   │
│  │ [9,900__________]       │   │
│  │                         │   │
│  │ 통화                    │   │
│  │ [원 (KRW) ▼]           │   │
│  └─────────────────────────┘   │
│                                 │
│  ┌─────────────────────────┐   │
│  │ 결제 정보               │   │
│  │                         │   │
│  │ 결제 주기               │   │
│  │ [월간 ▼]               │   │
│  │                         │   │
│  │ 매월 결제일             │   │
│  │ [15_____________]       │   │
│  │                         │   │
│  │ 결제 수단               │   │
│  │ [신용카드 ▼]           │   │
│  └─────────────────────────┘   │
│                                 │
├─────────────────────────────────┤
│  [ 취소 ]  [ 저장 ]             │  ← 액션 버튼
└─────────────────────────────────┘
```

**특징**:

- 모든 필드가 입력/선택 가능한 상태로 변경
- AddSubscription과 동일한 입력 컴포넌트 재사용
- 하단에 "취소"와 "저장" 버튼 배치
- 취소 시 원본 데이터로 복원

### 색상 및 스타일

**라이트 모드**:

```typescript
{
  background: '#FFFFFF',
  cardBackground: '#FFFFFF',
  text: '#000000',
  textSecondary: '#666666',
  border: '#E5E5E5',
  inputBackground: '#F5F5F5',
  primaryButton: '#007AFF',
  secondaryButton: '#F2F2F7',
  destructive: '#FF3B30'
}
```

**다크 모드**:

```typescript
{
  background: '#000000',
  cardBackground: '#1C1C1E',
  text: '#FFFFFF',
  textSecondary: '#ABABAB',
  border: '#38383A',
  inputBackground: '#2C2C2E',
  primaryButton: '#007AFF',
  secondaryButton: '#3A3A3C',
  destructive: '#FF453A'
}
```

## Error Handling

### 1. 로딩 실패

**시나리오**: 구독 정보를 불러오지 못한 경우

**처리**:

```typescript
if (loadError) {
  return (
    <ErrorView
      backgroundColor={theme.bg}
      textColor={theme.text}
      errorMessage={t("errors.notFound")}
      onRetry={() => loadSubscription(subscriptionId)}
    />
  );
}
```

### 2. 권한 오류

**시나리오**: 다른 사용자의 구독을 수정하려는 경우

**처리**:

```typescript
if (error.message.includes("unauthorized")) {
  Alert.alert(t("common.error"), t("errors.unauthorized"), [
    { text: t("common.ok"), onPress: () => navigation.goBack() },
  ]);
}
```

### 3. 네트워크 오류

**시나리오**: 저장 중 네트워크 연결이 끊긴 경우

**처리**:

```typescript
if (error.message.includes("network")) {
  Alert.alert(t("common.error"), t("errors.network"), [
    { text: t("common.cancel"), style: "cancel" },
    { text: t("common.retry"), onPress: () => handleSave() },
  ]);
}
```

### 4. 유효성 검증 오류

**시나리오**: 입력 값이 유효하지 않은 경우

**처리**:

```typescript
const validateForm = (): boolean => {
  if (!serviceName || serviceName.trim().length === 0) {
    Alert.alert(t("common.error"), "서비스 이름을 입력해주세요");
    return false;
  }

  if (serviceName.length > 50) {
    Alert.alert(t("common.error"), "서비스 이름은 50자 이하여야 합니다");
    return false;
  }

  const priceNumber = parseFloat(price.replace(/[,]/g, ""));
  if (isNaN(priceNumber) || priceNumber <= 0) {
    Alert.alert(t("common.error"), "유효한 금액을 입력해주세요");
    return false;
  }

  const dateNumber = parseInt(paymentDate);
  if (isNaN(dateNumber) || dateNumber < 1 || dateNumber > 31) {
    Alert.alert(t("common.error"), "결제일은 1-31 사이여야 합니다");
    return false;
  }

  return true;
};
```

### 5. 이미지 업로드 실패

**시나리오**: 이미지 업로드 중 오류 발생

**처리**:

```typescript
if (imageFile && !uploadResult.success) {
  Alert.alert(
    t("common.error"),
    "이미지 업로드에 실패했습니다. 이미지 없이 저장하시겠습니까?",
    [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.save"),
        onPress: () => saveWithoutImage(),
      },
    ]
  );
}
```

## Testing Strategy

### 1. 단위 테스트

**테스트 대상**:

- `validateForm()` 함수
- `getSubscriptionById()` 서비스 함수
- 데이터 변환 로직 (snake_case ↔ camelCase)

**테스트 케이스**:

```typescript
describe("SubscriptionDetail - validateForm", () => {
  it("빈 서비스 이름은 거부해야 함", () => {
    expect(validateForm({ serviceName: "" })).toBe(false);
  });

  it("50자를 초과하는 서비스 이름은 거부해야 함", () => {
    expect(validateForm({ serviceName: "a".repeat(51) })).toBe(false);
  });

  it("0 이하의 가격은 거부해야 함", () => {
    expect(validateForm({ price: "0" })).toBe(false);
    expect(validateForm({ price: "-100" })).toBe(false);
  });

  it("1-31 범위 밖의 결제일은 거부해야 함", () => {
    expect(validateForm({ paymentDate: "0" })).toBe(false);
    expect(validateForm({ paymentDate: "32" })).toBe(false);
  });

  it("유효한 입력은 통과해야 함", () => {
    expect(
      validateForm({
        serviceName: "Netflix",
        price: "9900",
        paymentDate: "15",
      })
    ).toBe(true);
  });
});
```

### 2. 통합 테스트

**테스트 시나리오**:

1. 구독 상세 화면 로드 → 데이터 표시 확인
2. 편집 모드 진입 → 입력 필드 활성화 확인
3. 데이터 수정 후 저장 → 데이터베이스 업데이트 확인
4. 취소 버튼 클릭 → 원본 데이터 복원 확인
5. 이미지 변경 → Storage 업로드 및 URL 업데이트 확인

### 3. E2E 테스트

**테스트 플로우**:

```
1. 홈 화면에서 구독 카드 탭
2. 상세 화면 로드 확인
3. "구독 수정" 버튼 탭
4. 서비스 이름 변경
5. 가격 변경
6. "저장" 버튼 탭
7. 성공 메시지 확인
8. 홈 화면으로 돌아가기
9. 변경된 정보가 카드에 반영되었는지 확인
```

## Performance Considerations

### 1. 이미지 최적화

- 이미지 선택 시 `quality: 0.8` 설정으로 파일 크기 최적화
- 이미지 미리보기는 `resizeMode="cover"` 사용
- 큰 이미지는 자동으로 리사이징

### 2. 캐시 무효화

- 구독 정보 수정 시 `clearCache()` 호출하여 홈 화면 캐시 무효화
- 홈 화면으로 돌아갈 때 자동으로 최신 데이터 로드

### 3. 낙관적 업데이트 (Optional)

- 저장 버튼 클릭 시 즉시 UI 업데이트
- 백그라운드에서 서버 동기화
- 실패 시 롤백 및 오류 메시지 표시

```typescript
const handleSaveOptimistic = async () => {
  // 1. 즉시 UI 업데이트
  const updatedData = { ...formData };
  setOriginalSubscription(updatedData);
  setIsEditMode(false);

  // 2. 백그라운드 저장
  try {
    const result = await updateSubscription(subscriptionId, updatedData);
    if (!result.success) {
      // 3. 실패 시 롤백
      setOriginalSubscription(previousData);
      Alert.alert(t("common.error"), result.error);
    }
  } catch (error) {
    // 롤백 및 오류 처리
  }
};
```

## Internationalization (i18n)

### 새로운 번역 키 추가

**파일 위치**: `locales/ko.json`, `locales/en.json`, `locales/ja.json`

**추가할 키**:

```json
{
  "subscriptionDetail": {
    "title": "구독 상세",
    "editTitle": "구독 수정",
    "editButton": "구독 수정",
    "saveButton": "저장",
    "cancelButton": "취소",
    "loadingError": "구독 정보를 불러올 수 없습니다",
    "saveSuccess": "구독 정보가 수정되었습니다",
    "saveError": "구독 정보 수정에 실패했습니다",
    "confirmCancel": "변경사항을 취소하시겠습니까?",
    "unsavedChanges": "저장하지 않은 변경사항이 있습니다"
  }
}
```

## Security Considerations

### 1. Row Level Security (RLS)

- Supabase RLS 정책에 의해 사용자는 자신의 구독만 조회/수정 가능
- `updateSubscription()` 함수에서 `user_id` 확인 필수

### 2. 입력 검증

- 클라이언트 측 유효성 검증 (길이, 범위, 타입)
- 서버 측 제약 조건 (CHECK constraints)

### 3. 이미지 업로드 보안

- 파일 타입 검증 (이미지만 허용)
- 파일 크기 제한
- Storage RLS 정책 적용

## Migration Plan

### Phase 1: 기본 구조 생성 (1일)

1. `SubscriptionDetail.tsx` 스크린 생성
2. Navigation 타입 및 라우트 추가
3. 읽기 모드 UI 구현
4. `getSubscriptionById()` 서비스 함수 구현

### Phase 2: 편집 기능 구현 (1일)

1. 편집 모드 UI 구현
2. 입력 필드 및 모달 추가
3. 유효성 검증 로직 구현
4. 저장/취소 기능 구현

### Phase 3: 이미지 관리 (0.5일)

1. 이미지 선택 기능 추가
2. 이미지 업로드 로직 구현
3. 이미지 제거 기능 구현

### Phase 4: 번역 및 테스트 (0.5일)

1. 번역 키 추가 (한국어, 영어, 일본어)
2. 통합 테스트 작성
3. 버그 수정 및 최적화

## Rollback Plan

### 문제 발생 시 대응

1. **Navigation 오류**: MainStack에서 SubscriptionDetail 라우트 제거
2. **데이터 손실**: 캐시 무효화 로직 비활성화
3. **성능 문제**: 낙관적 업데이트 비활성화
4. **UI 버그**: 편집 모드 비활성화, 읽기 전용으로 전환

### Feature Flag

```typescript
const ENABLE_SUBSCRIPTION_EDIT = true;

// Home.tsx
onPress={() => {
  if (ENABLE_SUBSCRIPTION_EDIT) {
    navigation.navigate('SubscriptionDetail', { subscriptionId: item.id });
  } else {
    console.log('구독 선택:', item.serviceName);
  }
}}
```

## Dependencies

### 기존 라이브러리 사용

- `@react-navigation/native`: 화면 네비게이션
- `styled-components`: 스타일링
- `expo-image-picker`: 이미지 선택
- `@supabase/supabase-js`: 데이터베이스 작업

### 새로운 의존성 없음

모든 기능은 기존 라이브러리로 구현 가능합니다.
