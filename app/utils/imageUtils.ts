import * as ImageManipulator from "expo-image-manipulator";

/**
 * 이미지 리사이징 유틸리티
 * OCR 처리를 위해 이미지를 최적화된 크기로 리사이징합니다.
 */

/**
 * 이미지를 OCR에 최적화된 크기로 리사이징
 * - 가로세로 비율을 유지하면서 리사이징
 * - 최대 크기: 1024×1024 (정사각형) 또는 1024×1536 (세로형)
 *
 * @param imageUri 원본 이미지 URI
 * @returns 리사이징된 이미지 URI
 */
export const resizeImageForOCR = async (imageUri: string): Promise<string> => {
  try {
    // 원본 크기 확인 겸 JPEG 변환 (갤러리 사진은 HEIC·WebP일 수 있고 서버는 JPEG·PNG만 받음)
    const imageInfo = await ImageManipulator.manipulateAsync(imageUri, [], {
      compress: 0.8,
      format: ImageManipulator.SaveFormat.JPEG,
    });

    const { width: originalWidth, height: originalHeight } = imageInfo;

    // 가로세로 비율 계산
    const aspectRatio = originalWidth / originalHeight;

    let targetWidth: number;
    let targetHeight: number;

    // 이미지 비율에 따라 최적 크기 결정
    if (aspectRatio >= 1) {
      // 가로가 더 긴 경우 (가로형 또는 정사각형)
      targetWidth = Math.min(originalWidth, 1024);
      targetHeight = Math.round(targetWidth / aspectRatio);

      // 높이가 1536을 초과하면 높이 기준으로 재조정
      if (targetHeight > 1536) {
        targetHeight = 1536;
        targetWidth = Math.round(targetHeight * aspectRatio);
      }
    } else {
      // 세로가 더 긴 경우 (세로형)
      targetHeight = Math.min(originalHeight, 1536);
      targetWidth = Math.round(targetHeight * aspectRatio);

      // 너비가 1024를 초과하면 너비 기준으로 재조정
      if (targetWidth > 1024) {
        targetWidth = 1024;
        targetHeight = Math.round(targetWidth / aspectRatio);
      }
    }

    // 이미 작으면 줄이지 않고 JPEG 변환본을 씀 (원본 URI는 HEIC·WebP일 수 있음)
    if (targetWidth >= originalWidth && targetHeight >= originalHeight) {
      console.log("[ImageUtils] 원본 이미지가 이미 최적 크기입니다.");
      return imageInfo.uri;
    }

    console.log(
      `[ImageUtils] 이미지 리사이징: ${originalWidth}×${originalHeight} → ${targetWidth}×${targetHeight}`,
    );

    // 이미지 리사이징 수행
    const resizedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [
        {
          resize: {
            width: targetWidth,
            height: targetHeight,
          },
        },
      ],
      {
        compress: 0.8, // 80% 품질로 압축
        format: ImageManipulator.SaveFormat.JPEG,
      },
    );

    return resizedImage.uri;
  } catch (error) {
    console.error("[ImageUtils] 이미지 리사이징 실패:", error);
    // 리사이징 실패 시 원본 이미지 반환
    return imageUri;
  }
};

/**
 * 이미지 압축 (리사이징 없이 품질만 조정)
 *
 * @param imageUri 원본 이미지 URI
 * @param quality 압축 품질 (0.0 ~ 1.0)
 * @returns 압축된 이미지 URI
 */
export const compressImage = async (imageUri: string, quality: number = 0.8): Promise<string> => {
  try {
    const compressedImage = await ImageManipulator.manipulateAsync(imageUri, [], {
      compress: quality,
      format: ImageManipulator.SaveFormat.JPEG,
    });

    return compressedImage.uri;
  } catch (error) {
    console.error("[ImageUtils] 이미지 압축 실패:", error);
    return imageUri;
  }
};
