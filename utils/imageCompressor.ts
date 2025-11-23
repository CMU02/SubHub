import * as ImageManipulator from "expo-image-manipulator";
import { File } from "expo-file-system";
import performanceMonitor from "./performanceMonitor";

// 최대 이미지 크기 (바이트)
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const TARGET_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB

// 최대 이미지 너비
const MAX_WIDTH = 1920;

/**
 * 이미지 파일 크기를 확인합니다
 * @param imageUri 이미지 파일 URI
 * @returns 파일 크기 (바이트)
 */
async function getImageSize(imageUri: string): Promise<number> {
  try {
    const file = new File(imageUri);
    const size = await file.size;
    return size;
  } catch (error) {
    console.error("이미지 크기 확인 실패:", error);
    return 0;
  }
}

/**
 * 이미지를 압축합니다
 * @param imageUri 원본 이미지 URI
 * @returns 압축된 이미지 URI
 */
async function compressImage(imageUri: string): Promise<string> {
  try {
    // 이미지 압축 및 리사이징
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [
        {
          resize: {
            width: MAX_WIDTH,
          },
        },
      ],
      {
        compress: 0.7,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    return manipulatedImage.uri;
  } catch (error) {
    console.error("이미지 압축 실패:", error);
    // 압축 실패 시 원본 URI 반환
    return imageUri;
  }
}

/**
 * 배치 압축 진행 상태 인터페이스
 */
export interface BatchCompressionProgress {
  current: number; // 현재 처리 중인 이미지 인덱스 (1부터 시작)
  total: number; // 전체 이미지 개수
  currentImageUri: string; // 현재 처리 중인 이미지 URI
}

/**
 * 배치 압축 결과 인터페이스
 */
export interface BatchCompressionResult {
  compressedUris: string[]; // 압축된 이미지 URI 배열
  originalSizes: number[]; // 원본 이미지 크기 배열 (바이트)
  compressedSizes: number[]; // 압축된 이미지 크기 배열 (바이트)
}

/**
 * 필요한 경우 이미지를 압축합니다
 * 5MB 이상의 이미지를 2MB 이하로 압축합니다
 * @param imageUri 원본 이미지 URI
 * @returns 압축된 이미지 URI (압축이 필요없으면 원본 URI)
 */
export async function compressImageIfNeeded(imageUri: string): Promise<string> {
  const operationId = `compress_${Date.now()}`;

  try {
    // 이미지 크기 확인
    const imageSize = await getImageSize(imageUri);

    // 5MB 이상인 경우에만 압축
    if (imageSize >= MAX_IMAGE_SIZE) {
      console.log(
        `이미지 크기: ${(imageSize / 1024 / 1024).toFixed(2)}MB - 압축 시작`
      );

      // 성능 모니터링 시작
      performanceMonitor.start(operationId, "이미지 압축", {
        originalSize: imageSize,
      });

      const compressedUri = await compressImage(imageUri);

      // 압축 후 크기 확인
      const compressedSize = await getImageSize(compressedUri);
      console.log(`압축 완료: ${(compressedSize / 1024 / 1024).toFixed(2)}MB`);

      // 압축 효과 로깅
      performanceMonitor.logCompressionEffect(imageSize, compressedSize);

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        compressedSize,
      });

      return compressedUri;
    }

    // 압축 불필요
    console.log(
      `이미지 크기: ${(imageSize / 1024 / 1024).toFixed(2)}MB - 압축 불필요`
    );
    return imageUri;
  } catch (error) {
    console.error("이미지 압축 처리 실패:", error);
    // 에러 발생 시 원본 URI 반환
    return imageUri;
  }
}

/**
 * 여러 이미지를 배치로 압축합니다
 * 5MB 이상의 이미지를 2MB 이하로 압축합니다
 * @param imageUris 원본 이미지 URI 배열
 * @param onProgress 진행 상태 콜백 함수 (선택)
 * @returns 배치 압축 결과 (압축된 URI 배열 및 크기 정보)
 */
export async function compressImagesBatch(
  imageUris: string[],
  onProgress?: (progress: BatchCompressionProgress) => void
): Promise<BatchCompressionResult> {
  const compressedUris: string[] = [];
  const originalSizes: number[] = [];
  const compressedSizes: number[] = [];

  const total = imageUris.length;

  for (let i = 0; i < imageUris.length; i++) {
    const imageUri = imageUris[i];
    const current = i + 1;

    // 진행 상태 콜백 호출
    if (onProgress) {
      onProgress({
        current,
        total,
        currentImageUri: imageUri,
      });
    }

    try {
      // 원본 이미지 크기 확인
      const originalSize = await getImageSize(imageUri);
      originalSizes.push(originalSize);

      // 이미지 압축 (필요한 경우)
      const compressedUri = await compressImageIfNeeded(imageUri);
      compressedUris.push(compressedUri);

      // 압축된 이미지 크기 확인
      const compressedSize = await getImageSize(compressedUri);
      compressedSizes.push(compressedSize);
    } catch (error) {
      console.error(`이미지 ${i + 1} 압축 실패:`, error);
      // 실패 시 원본 URI 사용
      compressedUris.push(imageUri);
      originalSizes.push(0);
      compressedSizes.push(0);
    }
  }

  return {
    compressedUris,
    originalSizes,
    compressedSizes,
  };
}
