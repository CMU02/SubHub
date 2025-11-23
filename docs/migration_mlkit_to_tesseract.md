# ML Kit → Tesseract.js 마이그레이션 가이드

## 마이그레이션 개요

SubHub 앱의 OCR 엔진을 Google ML Kit에서 Tesseract.js로 마이그레이션했습니다.

### 마이그레이션 이유

1. **크로스 플랫폼 호환성**: Tesseract.js는 iOS, Android, Web에서 동일하게 작동
2. **네이티브 의존성 제거**: 순수 JavaScript 라이브러리로 빌드 문제 감소
3. **오픈소스**: 완전한 오픈소스로 커스터마이징 가능
4. **언어 지원**: 100개 이상의 언어 지원
5. **트러블슈팅 용이**: 커뮤니티 지원 및 문서화가 잘 되어 있음

## 변경사항

### 1. 패키지 변경

#### 제거된 패키지

```bash
npm uninstall @react-native-ml-kit/text-recognition
```

#### 추가된 패키지

```bash
npm install tesseract.js@^5.1.1
```

### 2. 코드 변경

#### services/ocrService.ts

**변경 전 (ML Kit):**

```typescript
import TextRecognition from "@react-native-ml-kit/text-recognition";

const result = await TextRecognition.recognize(imageUri);
const text = result.text;
```

**변경 후 (Tesseract.js):**

```typescript
import { createWorker } from "tesseract.js";

// Worker 초기화 (한 번만)
this.worker = await createWorker("kor+eng", 1);

// OCR 실행
const result = await this.worker.recognize(imageUri);
const text = result.data.text;
const confidence = result.data.confidence;
```

### 3. 설정 파일 추가

#### metro.config.js (신규)

```javascript
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Tesseract.js 언어 데이터 파일 지원
config.resolver.assetExts.push("traineddata");

module.exports = config;
```

### 4. 주요 기능 변경

| 항목            | ML Kit | Tesseract.js                       |
| --------------- | ------ | ---------------------------------- |
| 초기화 시간     | 즉시   | 2-3초 (첫 실행 시)                 |
| 처리 속도       | 빠름   | 중간 (Worker 재사용 시 개선)       |
| 언어 지원       | 제한적 | 100개 이상                         |
| 신뢰도 정보     | 없음   | 있음 (0-100%)                      |
| 오프라인 지원   | 완전   | 부분적 (언어 데이터 다운로드 필요) |
| 네이티브 의존성 | 있음   | 없음                               |

## 성능 최적화

### Worker 재사용

```typescript
// ✅ 좋은 예: Worker 재사용
class OCRService {
  private worker: Worker | null = null;

  async initializeWorker() {
    if (!this.worker) {
      this.worker = await createWorker("kor+eng", 1);
    }
  }

  async recognizeText(imageUri: string) {
    await this.initializeWorker();
    return await this.worker.recognize(imageUri);
  }
}

// ❌ 나쁜 예: 매번 새로운 Worker 생성
async function recognizeText(imageUri: string) {
  const worker = await createWorker("kor+eng", 1); // 느림!
  const result = await worker.recognize(imageUri);
  await worker.terminate();
  return result;
}
```

### 이미지 최적화

```typescript
// 5MB 이상의 이미지는 자동으로 압축
const processedImageUri = await compressImageIfNeeded(imageUri);
const result = await ocrService.recognizeText(processedImageUri);
```

## 테스트 방법

### 1. 개발 환경에서 테스트

```bash
# 의존성 설치
npm install

# iOS 실행
npm run ios

# Android 실행
npm run android
```

### 2. OCR 기능 테스트

1. 앱 실행 후 카메라 화면으로 이동
2. 한국어/영어가 포함된 영수증 또는 문서 촬영
3. "이미지 분석 중..." 로딩 메시지 확인
4. 추출된 텍스트가 AddSubscription 화면에 표시되는지 확인

### 3. 성능 테스트

콘솔 로그에서 다음 정보 확인:

```
[OCR Service] OCR 처리 시작: file://...
[Tesseract] 진행률: 50.0%
[OCR Service] OCR 처리 완료 (5234ms)
[OCR Service] 추출된 텍스트 길이: 156자
[OCR Service] 신뢰도: 87.45%
```

## 트러블슈팅

### 문제 1: "Failed to load language data"

**원인**: 언어 데이터 다운로드 실패

**해결방법**:

1. 인터넷 연결 확인
2. 앱 재시작
3. 캐시 삭제: `npm start -- --clear`

### 문제 2: 처리 속도가 너무 느림

**원인**: Worker가 매번 새로 생성됨

**해결방법**:

1. Worker 재사용 확인
2. 이미지 크기 확인 (5MB 이하 권장)
3. 타임아웃 로그 확인

### 문제 3: 인식 정확도가 낮음

**원인**: 이미지 품질 문제

**해결방법**:

1. 밝고 선명한 이미지 사용
2. 텍스트가 수평으로 정렬된 이미지 사용
3. 배경과 텍스트의 대비가 명확한 이미지 사용

## 롤백 방법

마이그레이션에 문제가 있는 경우 이전 버전으로 롤백:

```bash
# Tesseract.js 제거
npm uninstall tesseract.js

# ML Kit 재설치
npm install @react-native-ml-kit/text-recognition@2.0.0

# 이전 코드로 복원
git checkout HEAD~1 -- services/ocrService.ts
git checkout HEAD~1 -- metro.config.js
```

## 추가 리소스

- [Tesseract.js 공식 문서](https://tesseract.projectnaptha.com/)
- [Tesseract.js GitHub](https://github.com/naptha/tesseract.js)
- [지원 언어 목록](https://github.com/naptha/tesseract.js/blob/master/docs/tesseract_lang_list.md)
- [SubHub Tesseract 설정 가이드](./tesseract_setup.md)

## 체크리스트

마이그레이션 완료 후 다음 항목을 확인하세요:

- [ ] 의존성 설치 완료 (`npm install`)
- [ ] iOS 빌드 성공 (`npm run ios`)
- [ ] Android 빌드 성공 (`npm run android`)
- [ ] 카메라 촬영 후 OCR 동작 확인
- [ ] 갤러리 이미지 선택 후 OCR 동작 확인
- [ ] 한국어 텍스트 인식 확인
- [ ] 영어 텍스트 인식 확인
- [ ] 에러 처리 동작 확인
- [ ] 성능 로그 확인
- [ ] 메모리 사용량 확인

## 결론

Tesseract.js로의 마이그레이션은 크로스 플랫폼 호환성과 유지보수성을 크게 향상시킵니다. 초기 로딩 시간이 약간 증가하지만, Worker 재사용을 통해 전체적인 사용자 경험은 유사하거나 더 나아질 수 있습니다.
