import {
  uploadImage,
  deleteImage,
  getPublicUrl,
} from "../services/storageService";
import { supabase } from "../utils/supabase";

// Supabase 모킹
jest.mock("../utils/supabase", () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    storage: {
      from: jest.fn(),
    },
  },
}));

// ImageCompressor 모킹
jest.mock("../utils/imageCompressor", () => ({
  compressImageIfNeeded: jest.fn((uri) => Promise.resolve(uri)),
}));

// ErrorHandler 모킹
jest.mock("../utils/errorHandler", () => ({
  handleError: jest.fn((error) => error.message || "알 수 없는 오류"),
  getErrorMessage: jest.fn((code) => {
    const messages: Record<string, string> = {
      invalid_file_type:
        "지원하지 않는 파일 형식입니다 (JPEG, PNG, WebP만 가능)",
      file_too_large: "이미지 크기는 5MB 이하여야 합니다",
      permission_denied: "접근 권한이 없습니다",
    };
    return messages[code] || "알 수 없는 오류";
  }),
}));

// Fetch 모킹
global.fetch = jest.fn(() =>
  Promise.resolve({
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024)),
  })
) as jest.Mock;

describe("StorageService", () => {
  const mockUser = { id: "test-user-id", email: "test@example.com" };
  const mockFile = {
    uri: "file:///path/to/image.jpg",
    name: "image.jpg",
    type: "image/jpeg",
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // 기본 사용자 인증 모킹
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: mockUser },
    });
  });

  describe("uploadImage", () => {
    it("이미지 업로드 성공", async () => {
      const mockUpload = jest.fn().mockResolvedValue({
        data: { path: "test-user-id/2025-10-18_abc123/image.jpg" },
        error: null,
      });

      const mockGetPublicUrl = jest.fn().mockReturnValue({
        data: { publicUrl: "https://example.com/image.jpg" },
      });

      (supabase.storage.from as jest.Mock).mockReturnValue({
        upload: mockUpload,
        getPublicUrl: mockGetPublicUrl,
      });

      const result = await uploadImage(mockFile);

      expect(result.success).toBe(true);
      expect(result.publicUrl).toBe("https://example.com/image.jpg");
      expect(result.path).toContain("test-user-id");
    });

    it("유효하지 않은 파일 형식으로 업로드 실패", async () => {
      const invalidFile = {
        ...mockFile,
        type: "application/pdf",
      };

      const result = await uploadImage(invalidFile);

      expect(result.success).toBe(false);
      expect(result.error).toContain("지원하지 않는 파일 형식");
    });

    it("로그인하지 않은 경우 업로드 실패", async () => {
      (supabase.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user: null },
      });

      const result = await uploadImage(mockFile);

      expect(result.success).toBe(false);
      expect(result.error).toBe("로그인이 필요합니다");
    });
  });

  describe("deleteImage", () => {
    it("이미지 삭제 성공", async () => {
      const mockRemove = jest.fn().mockResolvedValue({
        error: null,
      });

      (supabase.storage.from as jest.Mock).mockReturnValue({
        remove: mockRemove,
      });

      const result = await deleteImage(
        "test-user-id/2025-10-18_abc123/image.jpg"
      );

      expect(result.success).toBe(true);
      expect(mockRemove).toHaveBeenCalledWith([
        "test-user-id/2025-10-18_abc123/image.jpg",
      ]);
    });

    it("다른 사용자의 이미지 삭제 실패", async () => {
      const result = await deleteImage(
        "other-user-id/2025-10-18_abc123/image.jpg"
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("접근 권한이 없습니다");
    });
  });

  describe("getPublicUrl", () => {
    it("Public URL 가져오기 성공", () => {
      const mockGetPublicUrl = jest.fn().mockReturnValue({
        data: { publicUrl: "https://example.com/image.jpg" },
      });

      (supabase.storage.from as jest.Mock).mockReturnValue({
        getPublicUrl: mockGetPublicUrl,
      });

      const url = getPublicUrl("test-user-id/2025-10-18_abc123/image.jpg");

      expect(url).toBe("https://example.com/image.jpg");
      expect(mockGetPublicUrl).toHaveBeenCalledWith(
        "test-user-id/2025-10-18_abc123/image.jpg"
      );
    });
  });
});
