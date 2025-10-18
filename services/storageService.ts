import { supabase } from "../utils/supabase";

/**
 * 파일 정보 인터페이스
 */
export interface FileInfo {
  uri: string;
  name: string;
  type: string;
}

/**
 * 업로드 결과 인터페이스
 */
export interface UploadResult {
  success: boolean;
  publicUrl?: string;
  path?: string;
  error?: string;
}

/**
 * 에러 메시지 매핑
 */
const ERROR_MESSAGES: Record<string, string> = {
  file_too_large: "이미지 크기는 5MB 이하여야 합니다",
  invalid_file_type: "지원하지 않는 파일 형식입니다 (JPEG, PNG, WebP만 가능)",
  upload_failed: "이미지 업로드에 실패했습니다. 다시 시도해주세요",
  delete_failed: "이미지 삭제에 실패했습니다. 다시 시도해주세요",
  network_error: "네트워크 연결을 확인해주세요",
  permission_denied: "접근 권한이 없습니다",
  unknown_error: "작업에 실패했습니다. 다시 시도해주세요",
};

/**
 * Supabase 에러를 한국어 메시지로 변환
 */
const handleError = (error: any): string => {
  // Supabase 에러 코드 매핑
  if (error?.code) {
    return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unknown_error;
  }

  // 네트워크 에러
  if (
    error?.message?.includes("network") ||
    error?.message?.includes("fetch")
  ) {
    return ERROR_MESSAGES.network_error;
  }

  // 권한 에러
  if (
    error?.message?.includes("permission") ||
    error?.message?.includes("policy")
  ) {
    return ERROR_MESSAGES.permission_denied;
  }

  // 기본 에러 메시지
  return ERROR_MESSAGES.unknown_error;
};

/**
 * 파일 크기 검증 (Requirement 9.1)
 * @param fileSize 파일 크기 (bytes)
 * @returns 검증 결과
 */
const validateFileSize = (fileSize: number): boolean => {
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  return fileSize <= MAX_FILE_SIZE;
};

/**
 * 파일 형식 검증 (Requirement 8.3)
 * @param mimeType 파일 MIME 타입
 * @returns 검증 결과
 */
const validateFileType = (mimeType: string): boolean => {
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  return ALLOWED_TYPES.includes(mimeType.toLowerCase());
};

/**
 * 파일 경로 생성 (Requirement 9.3)
 * user_uuid/{YYYY-MM-DD}_{random_id}/{filename}
 * @param userId 사용자 ID
 * @param filename 원본 파일명
 * @returns 생성된 파일 경로
 */
const generateFilePath = (userId: string, filename: string): string => {
  // 현재 날짜 (YYYY-MM-DD)
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  // 랜덤 ID 생성
  const randomId = Math.random().toString(36).substring(2, 15);

  // 파일명 정리 (특수문자 제거)
  const cleanFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");

  // 경로 생성
  return `${userId}/${dateStr}_${randomId}/${cleanFilename}`;
};

/**
 * 이미지 업로드 (Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6)
 * @param file 업로드할 파일 정보
 * @returns 업로드 결과 (publicUrl, path 포함)
 */
export const uploadImage = async (file: FileInfo): Promise<UploadResult> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // 파일 형식 검증 (Requirement 8.3)
    if (!validateFileType(file.type)) {
      return {
        success: false,
        error: ERROR_MESSAGES.invalid_file_type,
      };
    }

    // React Native에서 파일 데이터 가져오기
    const response = await fetch(file.uri);
    const arrayBuffer = await response.arrayBuffer();
    const fileData = new Uint8Array(arrayBuffer);

    // 파일 크기 검증 (Requirement 9.1)
    if (!validateFileSize(fileData.byteLength)) {
      return {
        success: false,
        error: ERROR_MESSAGES.file_too_large,
      };
    }

    // 파일 경로 생성 (Requirement 9.3)
    const filePath = generateFilePath(user.id, file.name);

    // Supabase Storage에 업로드
    const { data, error } = await supabase.storage
      .from("subscription_images")
      .upload(filePath, fileData, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("이미지 업로드 에러:", error);
      return {
        success: false,
        error: handleError(error) || ERROR_MESSAGES.upload_failed,
      };
    }

    // Public URL 생성 (Requirement 9.4)
    const {
      data: { publicUrl },
    } = supabase.storage.from("subscription_images").getPublicUrl(data.path);

    return {
      success: true,
      publicUrl,
      path: data.path,
    };
  } catch (error) {
    console.error("이미지 업로드 예외:", error);
    return {
      success: false,
      error: handleError(error) || ERROR_MESSAGES.upload_failed,
    };
  }
};

/**
 * 이미지 삭제 (Requirement 10.4)
 * @param path 삭제할 파일 경로
 * @returns 삭제 성공 여부
 */
export const deleteImage = async (
  path: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // 파일 경로가 현재 사용자의 것인지 확인
    if (!path.startsWith(user.id)) {
      return {
        success: false,
        error: ERROR_MESSAGES.permission_denied,
      };
    }

    // Supabase Storage에서 삭제
    const { error } = await supabase.storage
      .from("subscription_images")
      .remove([path]);

    if (error) {
      console.error("이미지 삭제 에러:", error);
      return {
        success: false,
        error: handleError(error) || ERROR_MESSAGES.delete_failed,
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("이미지 삭제 예외:", error);
    return {
      success: false,
      error: handleError(error) || ERROR_MESSAGES.delete_failed,
    };
  }
};

/**
 * Public URL 가져오기
 * @param path 파일 경로
 * @returns Public URL
 */
export const getPublicUrl = (path: string): string => {
  const {
    data: { publicUrl },
  } = supabase.storage.from("subscription_images").getPublicUrl(path);

  return publicUrl;
};
