# Design Document

## Overview

OCR 기반 구독 추가 기능은 기존 카메라 캡처 화면(`CameraCapture.tsx`)에서 촬영하거나 갤러리에서 선택한 이미지를 ML Kit Text Recognition API로 처리하여 구독 서비스 이름과 요금을 자동으로 추출하고, 사용자가 확인/수정할 수 있는 폼 화면을 제공하는 기능입니다.

이 설계는 다음 원칙을 따릅니다:

- **기존 코드 재사용**: 이미 구현된 카메라 UI와 권한 처리 로직 활용
- **단일 책임 원칙**: OCR 처리, 파싱, UI를 별도 모듈로 분리
- **사용자 경험 우선**: 빠른 피드백과 명확한 오류 처리
- **확장 가능성**: 향후 추가 필드(결제일, 카테고리 등) 확장 가능한 구조

## Architecture

### High-Level Flow

```mermaid
graph TD
    A[CameraCapture Screen] -->|촬영/선택| B[Image URI]
    B --> C[OCR Service]
    C -->|텍스트 추출| D[Parser Service]
    D -->|파싱 결과| E[AddSubscription Screen]
    E -->|사용자 확인/수정| F[Supabase Save]
    F -->|성공| G[Home Screen]

    C -->|실패| H[Error Handler]
    H -->|빈 폼| E
    F -->|실패| H
```

### Component Architecture

```
screens/
├── CameraCapture.tsx (기존, 수정)
└── AddSubscription.tsx (신규)

services/
├── ocrService.ts (신규)
└── subscriptionParser.ts (신규)

utils/
└── imageCompressor.ts (신규)

types/
└── Subscription.ts (신규)
```

## Components and Interfaces

### 1. OCR Service (`services/ocrService.ts`)

OCR 처리를 담당하는 서비스 모듈입니다.

```typescript
interface OCRResult {
  success: boolean;
  text: string;
  error?: string;
}

interface OCRService {
  recognizeText(imageUri: string): Promise<OCRResult>;
}
```

**책임:**

- ML Kit Text Recognition API 호출
- 이미지 전처리 (압축, 리사이징)
- 타임아웃 처리 (15초)
- 에러 핸들링 및 로깅

**주요 메서드:**

- `recognizeText(imageUri: string)`: 이미지에서 텍스트 추출
- `compressImageIfNeeded(imageUri: string)`: 5MB 이상 이미지 압축

**의존성:**

- `@react-native-ml-kit/text-recognition`
- `expo-image-manipulator` (이미지 압축용, 필요시 추가)

### 2. Subscription Parser (`services/subscriptionParser.ts`)

추출된 텍스트에서 구독 정보를 파싱하는 서비스입니다.

```typescript
interface ParsedSubscription {
  serviceName: string;
  price: number;
}

interface SubscriptionParser {
  parse(text: string): ParsedSubscription;
}
```

**책임:**

- 서비스 이름 식별 (정규식 + 키워드 매칭)
- 금액 추출 및 정규화
- 신뢰도 기반 최적 결과 선택

**파싱 로직:**

1. **서비스 이름 식별**

   - 주요 구독 서비스 키워드 리스트 (20개 이상)
   - 대소문자 무시, 공백 허용
   - 예: "Netflix", "넷플릭스", "유튜브 프리미엄", "YouTube Premium"

2. **금액 추출**
   - 정규식 패턴: `/(\d{1,3}(,\d{3})*|\d+)\s*(원|KRW|USD|\$|₩)?/g`
   - 쉼표, 통화 기호 제거 후 숫자로 변환
   - 100원 미만 또는 1,000,000원 초과 금액 필터링
   - 여러 금액 발견 시 가장 큰 값 선택

### 3. AddSubscription Screen (`screens/AddSubscription.tsx`)

OCR 결과를 표시하고 사용자가 수정할 수 있는 폼 화면입니다.

```typescript
interface AddSubscriptionProps {
  route: RouteProp<MainStackList, "AddSubscription">;
  navigation: NativeStackNavigationProp<MainStackList, "AddSubscription">;
}

interface AddSubscriptionParams {
  serviceName?: string;
  price?: number;
}
```

**UI 구성:**

- 헤더: "구독 추가" 타이틀, 뒤로가기 버튼
- 서비스 이름 입력 필드 (TextInput)
- 요금 입력 필드 (TextInput, numeric keyboard)
- 저장 버튼 (하단 고정)
- 로딩 오버레이 (저장 중)
- 토스트 메시지 (성공/실패)

**상태 관리:**

```typescript
const [serviceName, setServiceName] = useState<string>("");
const [price, setPrice] = useState<string>("");
const [isLoading, setIsLoading] = useState<boolean>(false);
const [errors, setErrors] = useState<{ serviceName?: string; price?: string }>(
  {}
);
```

**유효성 검증:**

- 서비스 이름: 비어있지 않고, 공백만 포함하지 않음
- 요금: 숫자이고, 0보다 큼

**스타일링:**

- `styled-components` 사용
- `useColors()` 훅으로 테마 색상 적용
- `KeyboardAvoidingView`로 키보드 처리
- Safe Area 고려

### 4. CameraCapture Screen 수정

기존 `handleTakePicture`와 `handlePickImage` 함수를 수정하여 OCR 처리를 연동합니다.

**수정 사항:**

```typescript
const handleTakePicture = async () => {
  if (!cameraRef.current) return;

  const photo = await cameraRef.current.takePictureAsync();
  await processImageWithOCR(photo.uri);
};

const handlePickImage = async () => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 1,
  });

  if (!result.canceled) {
    await processImageWithOCR(result.assets[0].uri);
  }
};

const processImageWithOCR = async (imageUri: string) => {
  setIsProcessing(true);

  try {
    const ocrResult = await ocrService.recognizeText(imageUri);

    if (ocrResult.success) {
      const parsed = subscriptionParser.parse(ocrResult.text);
      navigation.navigate("AddSubscription", {
        serviceName: parsed.serviceName,
        price: parsed.price,
      });
    } else {
      // OCR 실패 시 빈 폼으로 이동
      showToast("텍스트를 인식할 수 없습니다. 수동으로 입력해주세요");
      navigation.navigate("AddSubscription", {});
    }
  } catch (error) {
    showToast("오류가 발생했습니다. 다시 시도해주세요");
  } finally {
    setIsProcessing(false);
  }
};
```

## Data Models

### Subscription Type

```typescript
// types/Subscription.ts
export interface Subscription {
  id: string;
  userId: string;
  serviceName: string;
  price: number;
  createdAt: string;
  updatedAt: string;
  // 향후 확장 가능 필드
  // billingDate?: number;
  // category?: string;
  // currency?: string;
}

export interface CreateSubscriptionInput {
  serviceName: string;
  price: number;
}
```

### Supabase Schema

```sql
-- subscriptions 테이블 (기존 또는 신규)
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  service_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
```

### Navigation Types 확장

```typescript
// navigations/MainStack.tsx
export type MainStackList = {
  Home: undefined;
  NotificationList: undefined;
  Settings: undefined;
  ChooseSubscriptionSource: undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number;
  };
};
```

## Error Handling

### Error Types

```typescript
enum OCRErrorType {
  NO_TEXT_FOUND = "NO_TEXT_FOUND",
  TIMEOUT = "TIMEOUT",
  PERMISSION_DENIED = "PERMISSION_DENIED",
  UNKNOWN = "UNKNOWN",
}

interface OCRError {
  type: OCRErrorType;
  message: string;
  originalError?: Error;
}
```

### Error Handling Strategy

1. **OCR 처리 실패**

   - 사용자에게 토스트 메시지 표시
   - 빈 폼 화면으로 이동하여 수동 입력 가능

2. **네트워크 오류 (Supabase 저장 실패)**

   - 재시도 옵션 제공
   - 폼 데이터 유지

3. **타임아웃**

   - 15초 후 자동 취소
   - 카메라 화면으로 복귀

4. **연속 실패 (3회 이상)**
   - 확인 다이얼로그 표시
   - 직접 입력 옵션 제안

## Testing Strategy

### Unit Tests

1. **subscriptionParser.ts**

   - 다양한 텍스트 입력에 대한 파싱 정확도 테스트
   - 엣지 케이스: 금액 없음, 서비스 이름 없음, 여러 금액 존재
   - 예상 입력 예시:
     ```
     "Netflix 구독료 17,000원"
     "유튜브 프리미엄 ₩9,900"
     "Spotify Premium $9.99"
     ```

2. **ocrService.ts**
   - 이미지 압축 로직 테스트
   - 타임아웃 처리 테스트
   - 에러 핸들링 테스트

### Integration Tests

1. **CameraCapture → OCR → AddSubscription 플로우**

   - 이미지 선택 후 OCR 처리 및 화면 전환
   - OCR 실패 시 빈 폼 표시

2. **AddSubscription → Supabase 저장**
   - 유효성 검증
   - 저장 성공/실패 처리

### Manual Testing Checklist

- [ ] 카메라로 청구서 촬영 후 OCR 처리
- [ ] 갤러리에서 스크린샷 선택 후 OCR 처리
- [ ] 텍스트 인식 실패 시 빈 폼 표시
- [ ] 폼에서 자동 입력된 값 수정
- [ ] 유효성 검증 오류 메시지 표시
- [ ] 저장 성공 후 홈 화면 이동
- [ ] 다크 모드에서 UI 확인
- [ ] 키보드 표시 시 입력 필드 가려짐 확인

## Performance Considerations

### 이미지 최적화

- **압축 전략**: 5MB 이상 이미지를 2MB로 리사이징
- **압축 라이브러리**: `expo-image-manipulator` 또는 React Native Image Resizer
- **압축 설정**:
  ```typescript
  {
    compress: 0.7,
    format: SaveFormat.JPEG,
    width: 1920, // 최대 너비
  }
  ```

### 메모리 관리

- OCR 처리 완료 후 이미지 URI 메모리 해제
- 대용량 이미지 처리 시 메모리 사용량 모니터링
- 백그라운드 전환 시 OCR 작업 일시 중지

### 응답 시간 목표

- OCR 처리: 평균 3초 이내 (95 percentile)
- 화면 전환: 300ms 이내
- Supabase 저장: 1초 이내

## Security Considerations

### 데이터 보안

1. **이미지 처리**

   - 이미지는 로컬에서만 처리, 외부 서버로 전송하지 않음
   - OCR 처리 후 임시 이미지 파일 삭제

2. **Supabase 인증**

   - Row Level Security (RLS) 정책 적용
   - 사용자는 자신의 구독 정보만 조회/수정 가능

   ```sql
   -- RLS 정책 예시
   CREATE POLICY "Users can only access their own subscriptions"
   ON subscriptions
   FOR ALL
   USING (auth.uid() = user_id);
   ```

3. **입력 검증**
   - 클라이언트 측 유효성 검증
   - 서버 측 추가 검증 (Supabase 함수 또는 트리거)

### 개인정보 보호

- OCR로 추출된 텍스트는 파싱 후 즉시 폐기
- 민감한 정보(카드 번호, 개인 식별 정보)는 저장하지 않음

## Accessibility

### 접근성 개선 사항

1. **스크린 리더 지원**

   - 모든 입력 필드에 `accessibilityLabel` 추가
   - 버튼에 명확한 `accessibilityHint` 제공

2. **색상 대비**

   - WCAG 2.1 AA 기준 준수 (4.5:1 대비율)
   - 다크 모드에서도 충분한 대비 유지

3. **터치 타겟 크기**
   - 최소 44x44pt 크기 보장
   - 버튼 간 충분한 간격 유지

## Future Enhancements

### Phase 2 기능 (향후 확장)

1. **추가 필드 지원**

   - 결제일 (billingDate)
   - 카테고리 (category)
   - 통화 (currency)
   - 메모 (notes)

2. **OCR 정확도 개선**

   - 사용자 피드백 기반 학습
   - 자주 사용되는 서비스 우선순위 조정
   - 커스텀 서비스 이름 저장

3. **배치 처리**

   - 여러 이미지 동시 처리
   - 한 번에 여러 구독 추가

4. **OCR 결과 미리보기**
   - 추출된 텍스트 전체 표시
   - 사용자가 직접 선택하여 필드에 입력

## Technical Debt & Risks

### 식별된 리스크

1. **OCR 정확도 (확률: 중, 영향: 중)**

   - 다양한 이미지 품질과 레이아웃에서 정확도 변동
   - 대응: 수동 입력 옵션 항상 제공, 사용자 피드백 수집

2. **성능 저하 (확률: 낮음, 영향: 중)**

   - 대용량 이미지 처리 시 메모리 부족
   - 대응: 이미지 압축, 타임아웃 설정

3. **Supabase 연결 실패 (확률: 낮음, 영향: 높음)**
   - 네트워크 불안정 시 저장 실패
   - 대응: 재시도 로직, 로컬 캐싱 (향후)

### 기술 부채

- 현재 파싱 로직은 정규식 기반으로 단순함
- 향후 ML 기반 NER(Named Entity Recognition) 도입 고려
- 테스트 커버리지 확보 필요

## Implementation Dependencies

### 필수 라이브러리

- `@react-native-ml-kit/text-recognition`: 이미 설치됨 ✅
- `expo-image-picker`: 이미 설치됨 ✅
- `expo-camera`: 이미 설치됨 ✅
- `@supabase/supabase-js`: 이미 설치됨 ✅
- `styled-components`: 이미 설치됨 ✅

### 추가 필요 라이브러리 (선택)

- `expo-image-manipulator`: 이미지 압축 및 리사이징 (필요시 추가)
  ```bash
  npx expo install expo-image-manipulator
  ```

### 환경 설정

- Supabase 프로젝트 설정 확인
- `subscriptions` 테이블 생성 (없는 경우)
- RLS 정책 설정

## Development Workflow

### 개발 순서

1. **Phase 1: 기반 구조**

   - 타입 정의 (`types/Subscription.ts`)
   - OCR 서비스 구현 (`services/ocrService.ts`)
   - 파서 서비스 구현 (`services/subscriptionParser.ts`)

2. **Phase 2: UI 구현**

   - AddSubscription 화면 생성
   - Navigation 타입 확장
   - CameraCapture 화면 수정

3. **Phase 3: 통합 및 테스트**

   - Supabase 연동
   - 에러 핸들링
   - 전체 플로우 테스트

4. **Phase 4: 최적화**
   - 이미지 압축 로직 추가
   - 성능 튜닝
   - 사용자 피드백 반영

### 개발 환경

- **개발 서버**: `npm start`
- **iOS 테스트**: `npm run ios`
- **Android 테스트**: `npm run android`
- **타입 체크**: `npx tsc --noEmit`

## Monitoring & Analytics

### 추적할 메트릭

1. **OCR 성공률**

   - 전체 시도 대비 성공 비율
   - 실패 원인 분류

2. **파싱 정확도**

   - 사용자가 수정한 필드 비율
   - 자주 수정되는 서비스 이름

3. **성능 메트릭**

   - OCR 처리 시간 (평균, 95 percentile)
   - 화면 전환 시간
   - 메모리 사용량

4. **사용자 행동**
   - 카메라 vs 갤러리 사용 비율
   - 수동 입력 vs OCR 사용 비율
   - 저장 성공률

### 로깅 전략

```typescript
// 예시 로깅
logger.info("OCR started", { imageSize, timestamp });
logger.success("OCR completed", { duration, textLength });
logger.error("OCR failed", { error, imageUri });
logger.info("Subscription saved", { serviceName, price });
```
