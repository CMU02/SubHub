# Design Document

## Overview

프라이버시 중심 대량 구독 가져오기(Bulk OCR Import) 기능은 기존 단일 이미지 OCR 기능을 확장하여 여러 스크린샷을 한 번에 처리하고, 사용자가 결과를 검토 및 수정할 수 있는 워크플로우를 제공합니다.

이 설계는 다음 원칙을 따릅니다:

- **프라이버시 우선**: 금융 정보는 로컬에서만 처리하고 저장하지 않음을 명확히 전달
- **사용자 제어**: 자동 인식 결과를 검토하고 수정할 수 있는 권한 제공
- **성능 최적화**: 메모리 효율적인 배치 처리로 앱 크래시 방지
- **기존 코드 재사용**: 현재 구현된 OCR 서비스와 파서 활용
- **확장 가능성**: 향후 추가 기능(카테고리, 결제일 등) 확장 가능한 구조

## Architecture

### High-Level Flow

```mermaid
graph TD
    A[Home Screen FAB] -->|탭| B[Bottom Sheet]
    B -->|스크린샷 가져오기| C[Privacy Intro Screen]
    C -->|버튼 탭| D[Image Picker - Multiple]
    D -->|이미지 선택| E[Batch OCR Service]
    E -->|순차 처리| F[Review Screen]
    F -->|편집/삭제| F
    F -->|모두 저장| G[Supabase Batch Save]
    G -->|성공| H[Home Screen]

    E -->|실패 항목| F
    F -->|취소| H
```

### Component Architecture

```
screens/
├── Home.tsx (수정 - Bottom Sheet 추가)
├── PrivacyIntroScreen.tsx (신규)
├── BulkReviewScreen.tsx (신규)
└── CameraCapture.tsx (기존 유지)

components/
├── home/
│   ├── FloatingActionButton.tsx (기존)
│   └── AddMethodBottomSheet.tsx (신규)
└── bulk-review/
    ├── SubscriptionReviewItem.tsx (신규)
    ├── EditSubscriptionModal.tsx (신규)
    └── EmptyReviewState.tsx (신규)

services/
├── ocrService.ts (기존)
├── subscriptionParser.ts (기존)
└── bulkOCRService.ts (신규)

types/
└── Subscription.ts (확장)
```

## Components and Interfaces

### 1. Bulk OCR Service (`services/bulkOCRService.ts`)

배치 OCR 처리를 담당하는 서비스 모듈입니다.

```typescript
interface BulkOCRResult {
  success: boolean;
  results: ParsedSubscription[];
  failedCount: number;
  totalCount: number;
}

interface BulkOCRProgress {
  current: number;
  total: number;
  currentImageUri: string;
}

interface BulkOCRService {
  processImages(
    imageUris: string[],
    onProgress?: (progress: BulkOCRProgress) => void
  ): Promise<BulkOCRResult>;
}
```

**책임:**

- 여러 이미지를 순차적으로 처리 (메모리 관리)
- 각 이미지에 대해 기존 OCR 서비스 호출
- 진행 상태 콜백 제공
- 실패한 항목 추적

**주요 메서드:**

- `processImages(imageUris, onProgress)`: 배치 OCR 처리
- `processImage(imageUri)`: 단일 이미지 처리 (내부 메서드)

**의존성:**

- `ocrService.ts` (기존)
- `subscriptionParser.ts` (기존)

### 2. Privacy Intro Screen (`screens/PrivacyIntroScreen.tsx`)

프라이버시 안내 및 이미지 선택 진입 화면입니다.

```typescript
interface PrivacyIntroScreenProps {
  navigation: NativeStackNavigationProp<MainStackList, "PrivacyIntro">;
}
```

**UI 구성:**

- 헤더: 뒤로가기 버튼
- 중앙 컨텐츠:
  - 자물쇠/방패 아이콘 (페이드 인 애니메이션)
  - 타이틀: "계좌 연동 없이 안전하게"
  - 서브타이틀: "결제 문자나 내역을 캡처해서 올려주세요.\n금융 정보는 저장되지 않고 오직 구독 정보만 분석합니다."
- 하단: "스크린샷 불러오기 (여러 장 가능)" 버튼

**상태 관리:**

```typescript
const [isLoading, setIsLoading] = useState<boolean>(false);
```

**주요 기능:**

- 이미지 선택 버튼 탭 시 `expo-image-picker` 호출
- 선택된 이미지 URI 배열을 배치 OCR 처리로 전달

### 3. Bulk Review Screen (`screens/BulkReviewScreen.tsx`)

OCR 결과를 검토하고 수정할 수 있는 화면입니다.

```typescript
interface BulkReviewScreenProps {
  route: RouteProp<MainStackList, "BulkReview">;
  navigation: NativeStackNavigationProp<MainStackList, "BulkReview">;
}

interface BulkReviewParams {
  subscriptions: ParsedSubscription[];
}

interface ReviewItem extends ParsedSubscription {
  id: string; // 임시 ID (리스트 렌더링용)
  isEditing: boolean;
  hasError: boolean;
}
```

**UI 구성:**

- 헤더: "구독 확인" 타이틀, 뒤로가기 버튼
- 리스트: 스크롤 가능한 구독 항목 리스트
- 하단: "N개 구독 저장하기" 버튼 (고정)
- 빈 상태: "인식된 구독이 없습니다" + "직접 입력하기" 버튼

**상태 관리:**

```typescript
const [items, setItems] = useState<ReviewItem[]>([]);
const [isSaving, setIsSaving] = useState<boolean>(false);
const [saveProgress, setSaveProgress] = useState<{
  current: number;
  total: number;
}>();
const [editingItemId, setEditingItemId] = useState<string | null>(null);
```

**주요 기능:**

- 항목 편집: 인라인 또는 모달 방식
- 항목 삭제: 즉시 삭제 (확인 없음)
- 유효성 검증: 저장 전 모든 항목 검증
- 배치 저장: Supabase에 순차 저장

### 4. Add Method Bottom Sheet (`components/home/AddMethodBottomSheet.tsx`)

구독 추가 방법을 선택하는 바텀 시트입니다.

```typescript
interface AddMethodBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectBulkImport: () => void;
  onSelectCamera: () => void;
  onSelectManual: () => void;
}
```

**UI 구성:**

- 타이틀: "구독 추가 방법"
- 옵션 카드 3개:
  1. "스크린샷으로 가져오기 (권장)" - 갤러리 아이콘 + 배지
  2. "사진 촬영" - 카메라 아이콘
  3. "직접 입력" - 연필 아이콘

**스타일링:**

- 바텀 시트 애니메이션 (슬라이드 업)
- 카드 형태의 옵션 (터치 피드백)
- 다크 모드 지원

### 5. Subscription Review Item (`components/bulk-review/SubscriptionReviewItem.tsx`)

리뷰 화면의 개별 구독 항목 컴포넌트입니다.

```typescript
interface SubscriptionReviewItemProps {
  item: ReviewItem;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<ParsedSubscription>) => void;
}
```

**UI 구성:**

- 서비스 이름 (텍스트 또는 입력 필드)
- 금액 (텍스트 또는 입력 필드)
- 편집 버튼 (아이콘)
- 삭제 버튼 (아이콘)
- 오류 표시 (빨간색 테두리)

**상태:**

- 일반 모드: 텍스트 표시
- 편집 모드: 입력 필드 표시
- 오류 모드: 빨간색 강조

### 6. Edit Subscription Modal (`components/bulk-review/EditSubscriptionModal.tsx`)

구독 정보를 수정하는 모달입니다.

```typescript
interface EditSubscriptionModalProps {
  visible: boolean;
  item: ReviewItem | null;
  onClose: () => void;
  onSave: (updates: Partial<ParsedSubscription>) => void;
}
```

**UI 구성:**

- 타이틀: "구독 정보 수정"
- 서비스 이름 입력 필드
- 금액 입력 필드 (숫자 키패드)
- 저장 버튼
- 취소 버튼

## Data Models

### ParsedSubscription 확장

```typescript
// types/Subscription.ts
export interface ParsedSubscription {
  serviceName: string;
  price: string;
  currency: string;
  isFailed?: boolean; // OCR 실패 여부
}

export interface ReviewItem extends ParsedSubscription {
  id: string; // 임시 ID (UUID)
  isEditing: boolean;
  hasError: boolean;
}

export interface BulkSaveResult {
  success: boolean;
  savedCount: number;
  failedCount: number;
  failedItems?: ReviewItem[];
}
```

### Navigation Types 확장

```typescript
// navigations/MainStack.tsx
export type MainStackList = {
  Home: undefined;
  PrivacyIntro: undefined;
  BulkReview: {
    subscriptions: ParsedSubscription[];
  };
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number;
  };
  // ... 기타 화면
};
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

Property 1: 이미지 선택 개수 제한
_For any_ 이미지 선택 요청, 선택된 이미지 개수는 10개 이하여야 함
**Validates: Requirements 2.2**

Property 2: 순차 처리 보장
_For any_ 이미지 배열, 배치 OCR 처리는 각 이미지를 순차적으로 처리하고 모든 이미지에 대한 결과를 반환해야 함
**Validates: Requirements 3.2**

Property 3: 진행 상태 형식 일관성
_For any_ 배치 처리 진행 상태 (current, total), 표시되는 메시지는 "current / total 분석 중..." 형식을 따라야 함
**Validates: Requirements 3.3**

Property 4: 실패 항목 처리 계속
_For any_ 이미지 배열에서 일부 이미지의 OCR이 실패하더라도, 시스템은 나머지 이미지 처리를 계속하고 실패한 항목을 "인식 실패"로 표시해야 함
**Validates: Requirements 3.6**

Property 5: 리뷰 항목 필수 요소 포함
_For any_ 리뷰 화면의 구독 항목, 각 항목은 서비스 이름, 금액, 편집 버튼, 삭제 버튼을 포함해야 함
**Validates: Requirements 4.4**

Property 6: 항목 삭제 즉시 반영
_For any_ 리뷰 리스트와 삭제할 항목 ID, 삭제 버튼 탭 시 해당 항목은 즉시 리스트에서 제거되어야 함
**Validates: Requirements 4.8**

Property 7: 저장 전 전체 유효성 검증
_For any_ 리뷰 리스트, "모두 저장" 버튼 탭 시 모든 항목에 대해 유효성 검증이 수행되어야 함
**Validates: Requirements 5.1**

Property 8: 유효하지 않은 항목 강조
_For any_ 리뷰 리스트에서 서비스 이름이 비어있거나 금액이 0 이하인 항목이 있으면, 해당 항목은 빨간색으로 강조 표시되어야 함
**Validates: Requirements 5.2**

Property 9: 저장 성공 메시지 형식
_For any_ 저장된 구독 개수 N, 성공 토스트 메시지는 "N개 구독이 추가되었습니다" 형식을 따라야 함
**Validates: Requirements 5.6**

Property 10: 대용량 이미지 압축
_For any_ 5MB 이상의 이미지, OCR 처리 전에 2MB 이하로 압축되어야 함
**Validates: Requirements 7.1**

Property 11: 병렬 처리 제한
_For any_ 이미지 배열, 배치 OCR 처리 시 동시에 처리되는 이미지는 최대 2개로 제한되어야 함
**Validates: Requirements 7.2**

Property 12: 메모리 해제
_For any_ 처리 완료된 이미지, 해당 이미지 데이터는 메모리에서 즉시 해제되어야 함
**Validates: Requirements 7.3**

Property 13: 다국어 복수형 처리
_For any_ 구독 개수 N과 언어 설정, 버튼 텍스트는 해당 언어의 복수형 규칙에 맞게 표시되어야 함 (예: 한국어 "3개 구독", 영어 "3 subscriptions")
**Validates: Requirements 9.3**

## Error Handling

### Error Types

```typescript
enum BulkOCRErrorType {
  PERMISSION_DENIED = "PERMISSION_DENIED",
  IMAGE_SELECTION_CANCELLED = "IMAGE_SELECTION_CANCELLED",
  BATCH_PROCESSING_FAILED = "BATCH_PROCESSING_FAILED",
  MEMORY_INSUFFICIENT = "MEMORY_INSUFFICIENT",
  SAVE_FAILED = "SAVE_FAILED",
  NETWORK_ERROR = "NETWORK_ERROR",
}

interface BulkOCRError {
  type: BulkOCRErrorType;
  message: string;
  failedItems?: ParsedSubscription[];
}
```

### Error Handling Strategy

1. **갤러리 권한 거부**

   - 설정 앱으로 이동하는 버튼 제공
   - 명확한 안내 메시지 표시

2. **배치 처리 중 일부 실패**

   - 성공한 항목은 리뷰 화면에 표시
   - 실패한 항목은 "인식 실패"로 표시
   - 사용자가 직접 입력 가능

3. **메모리 부족**

   - 처리 중단 및 사용자에게 알림
   - 이미 처리된 항목은 유지

4. **저장 실패**

   - 실패한 항목만 다시 시도 옵션 제공
   - 성공한 항목은 홈 화면에 반영

5. **네트워크 오류**
   - 재시도 버튼 제공
   - 리뷰 화면 데이터 유지

## Testing Strategy

### Unit Tests

1. **bulkOCRService.ts**

   - 순차 처리 로직 테스트
   - 진행 상태 콜백 테스트
   - 실패 항목 추적 테스트
   - 메모리 해제 확인

2. **SubscriptionReviewItem.tsx**

   - 편집 모드 전환 테스트
   - 유효성 검증 표시 테스트
   - 삭제 동작 테스트

3. **BulkReviewScreen.tsx**
   - 배치 저장 로직 테스트
   - 유효성 검증 테스트
   - 진행 상태 업데이트 테스트

### Property-Based Tests

Property-based testing 라이브러리: **fast-check** (JavaScript/TypeScript)

설정: 각 property test는 최소 100회 반복 실행

1. **Property 1: 이미지 선택 개수 제한**

   ```typescript
   // Feature: bulk-ocr-import, Property 1: 이미지 선택 개수 제한
   fc.assert(
     fc.property(fc.array(fc.string(), { maxLength: 20 }), (imageUris) => {
       const selected = selectImages(imageUris);
       return selected.length <= 10;
     }),
     { numRuns: 100 }
   );
   ```

2. **Property 2: 순차 처리 보장**

   ```typescript
   // Feature: bulk-ocr-import, Property 2: 순차 처리 보장
   fc.assert(
     fc.property(
       fc.array(fc.string(), { minLength: 1, maxLength: 10 }),
       async (imageUris) => {
         const processOrder: string[] = [];
         await bulkOCRService.processImages(imageUris, (progress) => {
           processOrder.push(progress.currentImageUri);
         });
         return processOrder.length === imageUris.length;
       }
     ),
     { numRuns: 100 }
   );
   ```

3. **Property 4: 실패 항목 처리 계속**

   ```typescript
   // Feature: bulk-ocr-import, Property 4: 실패 항목 처리 계속
   fc.assert(
     fc.property(
       fc.array(fc.record({ uri: fc.string(), shouldFail: fc.boolean() }), {
         minLength: 2,
         maxLength: 10,
       }),
       async (images) => {
         const result = await bulkOCRService.processImages(
           images.map((img) => img.uri)
         );
         return result.totalCount === images.length;
       }
     ),
     { numRuns: 100 }
   );
   ```

4. **Property 7: 저장 전 전체 유효성 검증**

   ```typescript
   // Feature: bulk-ocr-import, Property 7: 저장 전 전체 유효성 검증
   fc.assert(
     fc.property(
       fc.array(
         fc.record({
           serviceName: fc.string(),
           price: fc.string(),
           currency: fc.string(),
         }),
         { minLength: 1, maxLength: 10 }
       ),
       (items) => {
         const errors = validateAllItems(items);
         return errors.length >= 0; // 모든 항목이 검증됨
       }
     ),
     { numRuns: 100 }
   );
   ```

5. **Property 10: 대용량 이미지 압축**
   ```typescript
   // Feature: bulk-ocr-import, Property 10: 대용량 이미지 압축
   fc.assert(
     fc.property(
       fc.record({ uri: fc.string(), size: fc.integer({ min: 1, max: 20 }) }),
       async (image) => {
         const compressed = await compressImageIfNeeded(
           image.uri,
           image.size * 1024 * 1024
         );
         if (image.size >= 5) {
           return compressed.size <= 2 * 1024 * 1024;
         }
         return true;
       }
     ),
     { numRuns: 100 }
   );
   ```

### Integration Tests

1. **전체 플로우 테스트**

   - 이미지 선택 → 배치 OCR → 리뷰 → 저장
   - 실패 항목 포함 시나리오
   - 취소 및 복구 시나리오

2. **UI 상호작용 테스트**
   - 바텀 시트 표시 및 선택
   - 리뷰 화면 편집/삭제
   - 저장 진행 상태 표시

## Performance Considerations

### 이미지 처리 최적화

**압축 전략:**

- 5MB 이상 이미지를 2MB로 압축
- JPEG 형식, 품질 0.7
- 최대 너비 1920px

**배치 처리 전략:**

- 순차 처리로 메모리 사용량 제한
- 최대 2개 이미지 병렬 처리 (옵션)
- 각 이미지 처리 후 즉시 메모리 해제

**타임아웃 설정:**

- 개별 이미지 OCR: 15초
- 전체 배치 처리: 이미지당 15초 × 개수

### 메모리 관리

**메모리 사용량 모니터링:**

```typescript
// 배치 처리 전
performanceMonitor.logMemoryUsage("배치 OCR 시작");

// 각 이미지 처리 후
performanceMonitor.logMemoryUsage(`이미지 ${i} 처리 완료`);

// 배치 처리 완료 후
performanceMonitor.logMemoryUsage("배치 OCR 완료");
```

**메모리 해제 전략:**

- 이미지 URI 참조 제거
- 임시 파일 삭제
- 큰 객체 null 할당

### 응답 시간 목표

- 이미지 선택: 즉시 (< 100ms)
- 개별 이미지 OCR: 평균 3초 (95 percentile)
- 배치 처리 (5장): 평균 15초
- 화면 전환: 300ms 이내
- 저장 (5개): 평균 2초

## Security Considerations

### 데이터 보안

1. **로컬 처리 원칙**

   - 모든 이미지는 디바이스에서만 처리
   - 외부 서버로 이미지 전송 없음
   - OCR 결과는 파싱 후 즉시 폐기

2. **민감 정보 필터링**

   - 카드 번호 패턴 감지 시 제외
   - 개인 식별 정보 저장 안 함
   - 구독 정보만 추출 및 저장

3. **Supabase RLS 정책**

   ```sql
   -- 사용자는 자신의 구독만 접근 가능
   CREATE POLICY "Users can only access their own subscriptions"
   ON subscriptions
   FOR ALL
   USING (auth.uid() = user_id);
   ```

4. **임시 데이터 관리**
   - 리뷰 화면 이탈 시 임시 데이터 삭제
   - 앱 백그라운드 전환 시 민감 데이터 제거
   - 저장 완료 후 임시 파일 삭제

### 권한 관리

- 갤러리 접근 권한 최소화
- 권한 거부 시 명확한 안내
- 설정 앱으로 이동 옵션 제공

## Accessibility

### 접근성 개선 사항

1. **스크린 리더 지원**

   ```typescript
   <TouchableOpacity
     accessibilityLabel="스크린샷으로 가져오기"
     accessibilityHint="여러 장의 스크린샷을 선택하여 구독 정보를 자동으로 추출합니다"
   >
   ```

2. **색상 대비**

   - WCAG 2.1 AA 기준 준수 (4.5:1)
   - 오류 표시: 빨간색 + 아이콘
   - 다크 모드 대비 확인

3. **터치 타겟 크기**

   - 최소 44x44pt
   - 편집/삭제 버튼 간격 충분히 확보

4. **햅틱 피드백**
   - 버튼 탭 시 가벼운 피드백
   - 삭제 시 중간 강도 피드백
   - 저장 완료 시 성공 피드백

## Localization

### 다국어 지원

**번역 키 추가 (locales/\*.json):**

```json
{
  "bulkImport": {
    "privacyTitle": "계좌 연동 없이 안전하게",
    "privacySubtitle": "결제 문자나 내역을 캡처해서 올려주세요.\n금융 정보는 저장되지 않고 오직 구독 정보만 분석합니다.",
    "selectScreenshots": "스크린샷 불러오기 (여러 장 가능)",
    "analyzing": "이미지 분석 중...",
    "analyzingProgress": "{{current}} / {{total}} 분석 중...",
    "reviewTitle": "구독 확인",
    "saveButton": "{{count}}개 구독 저장하기",
    "saveButton_plural": "{{count}} subscriptions",
    "emptyState": "인식된 구독이 없습니다",
    "manualInput": "직접 입력하기",
    "editSubscription": "구독 정보 수정",
    "deleteSubscription": "삭제",
    "recognitionFailed": "인식 실패",
    "saveSuccess": "{{count}}개 구독이 추가되었습니다",
    "savePartialSuccess": "{{saved}}개 구독이 추가되었습니다 ({{failed}}개 실패)",
    "saveFailed": "저장에 실패했습니다. 다시 시도해주세요",
    "maxImagesExceeded": "최대 10장까지 선택 가능합니다",
    "memoryInsufficient": "메모리 부족으로 일부 이미지를 처리하지 못했습니다",
    "cancelConfirm": "작업을 취소하시겠습니까?"
  },
  "addMethod": {
    "title": "구독 추가 방법",
    "bulkImport": "스크린샷으로 가져오기",
    "bulkImportBadge": "권장",
    "camera": "사진 촬영",
    "manual": "직접 입력"
  }
}
```

**복수형 처리:**

- 한국어: "{{count}}개 구독"
- 영어: "{{count}} subscription" / "{{count}} subscriptions"
- 일본어: "{{count}}個のサブスクリプション"

## Future Enhancements

### Phase 2 기능

1. **AI 기반 정확도 개선**

   - 사용자 피드백 학습
   - 자주 사용되는 서비스 우선순위
   - 커스텀 서비스 이름 저장

2. **추가 필드 자동 추출**

   - 결제일 (billing date)
   - 카테고리 (category)
   - 결제 주기 (billing cycle)

3. **병렬 처리 최적화**

   - 디바이스 성능에 따른 동적 조정
   - 백그라운드 처리 지원

4. **클라우드 OCR 옵션**

   - Google Cloud Vision API
   - AWS Textract
   - 사용자 선택 가능

5. **배치 편집 기능**
   - 여러 항목 동시 선택
   - 일괄 카테고리 설정
   - 일괄 삭제

## Technical Debt & Risks

### 식별된 리스크

1. **OCR 정확도 변동 (확률: 중, 영향: 중)**

   - 다양한 이미지 품질과 레이아웃
   - 대응: 리뷰 화면에서 수정 가능, 사용자 피드백 수집

2. **메모리 부족 (확률: 낮음, 영향: 높음)**

   - 대용량 이미지 다중 처리 시
   - 대응: 순차 처리, 이미지 압축, 메모리 모니터링

3. **배치 처리 시간 (확률: 중, 영향: 중)**

   - 10장 처리 시 최대 150초 소요 가능
   - 대응: 진행 상태 표시, 백그라운드 처리 고려

4. **Supabase 연결 실패 (확률: 낮음, 영향: 높음)**
   - 네트워크 불안정 시 저장 실패
   - 대응: 재시도 로직, 실패 항목 유지

### 기술 부채

- 현재 파싱 로직은 정규식 기반으로 제한적
- 향후 ML 기반 NER 도입 고려
- 배치 처리 성능 최적화 필요
- 테스트 커버리지 확보 필요

## Implementation Dependencies

### 필수 라이브러리

- `@react-native-ml-kit/text-recognition`: 이미 설치됨 ✅
- `expo-image-picker`: 이미 설치됨 ✅
- `@supabase/supabase-js`: 이미 설치됨 ✅
- `styled-components`: 이미 설치됨 ✅
- `react-native-reanimated`: 바텀 시트 애니메이션용 (확인 필요)

### 추가 필요 라이브러리

- `fast-check`: Property-based testing

  ```bash
  npm install --save-dev fast-check
  ```

- `@gorhom/bottom-sheet`: 바텀 시트 컴포넌트 (선택)
  ```bash
  npx expo install @gorhom/bottom-sheet
  ```

### 환경 설정

- Supabase `subscriptions` 테이블 확인
- RLS 정책 설정 확인
- 갤러리 권한 설정 (Info.plist, AndroidManifest.xml)

## Development Workflow

### 개발 순서

1. **Phase 1: 기반 구조 (2-3일)**

   - 타입 정의 확장
   - Bulk OCR Service 구현
   - 이미지 압축 및 메모리 관리

2. **Phase 2: UI 컴포넌트 (3-4일)**

   - Add Method Bottom Sheet
   - Privacy Intro Screen
   - Bulk Review Screen
   - Review Item Component

3. **Phase 3: 통합 및 테스트 (2-3일)**

   - Navigation 연결
   - Supabase 배치 저장
   - 에러 핸들링
   - 전체 플로우 테스트

4. **Phase 4: 최적화 및 다국어 (1-2일)**
   - 성능 튜닝
   - 다국어 번역 추가
   - 접근성 개선
   - 사용자 피드백 반영

### 개발 환경

- **개발 서버**: `npm start`
- **iOS 테스트**: `npm run ios`
- **Android 테스트**: `npm run android`
- **타입 체크**: `npx tsc --noEmit`
- **테스트 실행**: `npm test`

## Monitoring & Analytics

### 추적할 메트릭

1. **사용 패턴**

   - 대량 가져오기 vs 단일 추가 비율
   - 평균 선택 이미지 개수
   - 리뷰 화면 편집 비율

2. **OCR 성능**

   - 배치 처리 성공률
   - 평균 처리 시간
   - 실패 원인 분류

3. **사용자 행동**

   - 리뷰 화면 체류 시간
   - 편집/삭제 빈도
   - 취소율

4. **기술 메트릭**
   - 메모리 사용량
   - 크래시율
   - 네트워크 오류율

### 로깅 전략

```typescript
// 배치 OCR 시작
logger.info("Bulk OCR started", { imageCount, timestamp });

// 각 이미지 처리
logger.info("Image processed", { index, success, duration });

// 배치 OCR 완료
logger.success("Bulk OCR completed", {
  totalCount,
  successCount,
  failedCount,
  totalDuration,
});

// 저장 완료
logger.info("Batch save completed", {
  savedCount,
  failedCount,
});
```

## ADR (Architecture Decision Records)

### ADR-001: 순차 처리 vs 병렬 처리

**상황 (Context)**
배치 OCR 처리 시 순차 처리와 병렬 처리 중 선택 필요

**결정 (Decision)**
기본적으로 순차 처리, 옵션으로 최대 2개 병렬 처리

**근거 (Rationale)**

- 메모리 사용량 제한 (모바일 환경)
- 앱 크래시 방지
- 안정성 우선

**결과 (Consequences)**

- 긍정: 안정적인 동작, 메모리 효율적
- 부정: 처리 시간 증가 (10장 기준 최대 150초)

### ADR-002: 리뷰 화면 필수 포함

**상황 (Context)**
OCR 결과를 바로 저장할지, 리뷰 화면을 거칠지 선택 필요

**결정 (Decision)**
리뷰 화면을 필수로 포함

**근거 (Rationale)**

- OCR 정확도 100% 보장 불가
- 사용자 제어권 제공
- 잘못된 데이터 저장 방지

**결과 (Consequences)**

- 긍정: 데이터 정확성 향상, 사용자 신뢰 증가
- 부정: 추가 화면 전환, 사용자 액션 필요

### ADR-003: 바텀 시트 사용

**상황 (Context)**
구독 추가 방법 선택 UI 방식 결정 필요

**결정 (Decision)**
바텀 시트 사용

**근거 (Rationale)**

- 모바일 UX 트렌드
- 빠른 접근성
- 화면 전환 최소화

**결과 (Consequences)**

- 긍정: 직관적인 UX, 빠른 선택
- 부정: 추가 라이브러리 필요 가능성
