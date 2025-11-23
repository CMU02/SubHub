# Tesseract.js 설정 가이드

## 개요

SubHub 앱은 이미지에서 텍스트를 추출하기 위해 Tesseract.js를 사용합니다. Google ML Kit에서 Tesseract.js로 마이그레이션했습니다.

## 주요 변경사항

### 1. 패키지 변경

**이전 (ML Kit):**

```json
"@react-native-ml-kit/text-recognition": "2.0.0"
```

**현재 (Tesseract.js):**

```json
"tesseract.js": "^5.1.1"
```

### 2. OCR 서비스 변경

- **언어 지원**: 한국어(kor) + 영어(eng) 동시 인식
- **Worker 재사용**: 성능 향상을 위해 Worker 인스턴스 캐싱
- **타임아웃**: 30초 (초기화 시간 포함)
- **신뢰도**: OCR 결과에 신뢰도(confidence) 정보 포함

### 3. 장점

- **크로스 플랫폼**: iOS, Android, Web 모두 동일한 코드로 작동
- **오픈소스**: 완전한 오픈소스 라이브러리
- **언어 지원**: 100개 이상의 언어 지원
- **커스터마이징**: 필요시 학습 데이터 커스터마이징 가능
- **네이티브 의존성 없음**: 순수 JavaScript로 작동

### 4. 단점 및 고려사항

- **초기화 시간**: 첫 실행 시 언어 데이터 다운로드 필요 (약 2-3초)
- **처리 속도**: ML Kit보다 느릴 수 있음 (하지만 Worker 재사용으로 개선)
- **메모리 사용**: 언어 데이터를 메모리에 로드

## 사용 방법

### OCR 서비스 사용

```typescript
import ocrService from "../services/ocrService";

// 이미지에서 텍스트 추출
const result = await ocrService.recognizeText(imageUri);

if (result.success) {
  console.log("추출된 텍스트:", result.text);
} else {
  console.error("OCR 실패:", result.error?.message);
}
```

### Worker 종료 (선택사항)

앱 종료 시 또는 메모리 정리가 필요한 경우:

```typescript
await ocrService.terminateWorker();
```

## 성능 최적화

1. **Worker 재사용**: Worker 인스턴스를 캐싱하여 재사용
2. **이미지 압축**: 5MB 이상의 이미지는 자동으로 압축
3. **타임아웃 설정**: 30초 타임아웃으로 무한 대기 방지
4. **성능 모니터링**: 처리 시간 및 신뢰도 로깅

## 트러블슈팅

### 1. 언어 데이터 다운로드 실패

**증상**: "Failed to load language data" 에러

**해결방법**:

- 인터넷 연결 확인
- 앱 재시작
- 캐시 삭제 후 재시도

### 2. 느린 처리 속도

**증상**: OCR 처리가 10초 이상 소요

**해결방법**:

- 이미지 크기 확인 (5MB 이하 권장)
- 이미지 해상도 낮추기
- Worker 재사용 확인

### 3. 낮은 인식 정확도

**증상**: 텍스트가 잘못 인식됨

**해결방법**:

- 이미지 품질 향상 (밝기, 대비)
- 텍스트가 명확한 이미지 사용
- 한국어/영어 혼용 텍스트 확인

## 참고 자료

- [Tesseract.js 공식 문서](https://tesseract.projectnaptha.com/)
- [Tesseract.js GitHub](https://github.com/naptha/tesseract.js)
- [지원 언어 목록](https://github.com/naptha/tesseract.js/blob/master/docs/tesseract_lang_list.md)
