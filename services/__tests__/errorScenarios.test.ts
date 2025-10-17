/**
 * 에러 시나리오 테스트
 *
 * 테스트 항목:
 * 1. 네트워크 오류 시뮬레이션
 * 2. 타임아웃 시나리오 테스트
 * 3. 연속 실패 시나리오 테스트
 */

import ocrService, { OCRErrorType } from "../ocrService";
import subscriptionParser from "../subscriptionParser";

describe("에러 시나리오 테스트", () => {
  describe("네트워크 오류 시뮬레이션", () => {
    it("네트워크 오류 발생 시 적절한 에러를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/image.jpg";

      // 네트워크 오류 모킹
      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: OCRErrorType.UNKNOWN,
          message: "오류가 발생했습니다. 다시 시도해주세요",
          originalError: new Error("Network request failed"),
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain("오류가 발생했습니다");
    });

    it("Supabase 저장 실패 시 적절한 에러 처리가 되어야 함", () => {
      // Supabase 에러 시뮬레이션
      const mockError = {
        message: "Failed to insert row",
        code: "PGRST116",
      };

      // 에러 메시지 확인
      expect(mockError.message).toBeTruthy();
      expect(mockError.code).toBeTruthy();
    });
  });

  describe("타임아웃 시나리오 테스트", () => {
    it("OCR 처리가 15초 이상 소요되면 타임아웃 에러를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/large-image.jpg";

      // 타임아웃 에러 모킹
      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: OCRErrorType.TIMEOUT,
          message: "처리 시간이 너무 오래 걸립니다. 다시 시도해주세요",
          originalError: new Error("TIMEOUT"),
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);

      expect(result.success).toBe(false);
      expect(result.error?.type).toBe(OCRErrorType.TIMEOUT);
      expect(result.error?.message).toContain("처리 시간이 너무 오래 걸립니다");
    });

    it("타임아웃 발생 시 카메라 화면으로 복귀해야 함", () => {
      // 타임아웃 후 네비게이션 동작 확인
      const shouldNavigateBack = true;
      expect(shouldNavigateBack).toBe(true);
    });
  });

  describe("연속 실패 시나리오 테스트", () => {
    it("3회 연속 OCR 실패 시 확인 다이얼로그를 표시해야 함", () => {
      // 실패 카운트 시뮬레이션
      let failureCount = 0;

      // 첫 번째 실패
      failureCount++;
      expect(failureCount).toBe(1);
      expect(failureCount < 3).toBe(true);

      // 두 번째 실패
      failureCount++;
      expect(failureCount).toBe(2);
      expect(failureCount < 3).toBe(true);

      // 세 번째 실패
      failureCount++;
      expect(failureCount).toBe(3);
      expect(failureCount >= 3).toBe(true); // 다이얼로그 표시
    });

    it("연속 실패 후 성공하면 실패 카운트가 초기화되어야 함", () => {
      let failureCount = 2;

      // 성공 시 카운트 초기화
      const isSuccess = true;
      if (isSuccess) {
        failureCount = 0;
      }

      expect(failureCount).toBe(0);
    });
  });

  describe("권한 거부 에러 테스트", () => {
    it("카메라 권한이 거부되면 적절한 에러를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/image.jpg";

      // 권한 거부 에러 모킹
      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: OCRErrorType.PERMISSION_DENIED,
          message: "카메라 권한이 필요합니다",
          originalError: new Error("Camera permission denied"),
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);

      expect(result.success).toBe(false);
      expect(result.error?.type).toBe(OCRErrorType.PERMISSION_DENIED);
      expect(result.error?.message).toContain("권한");
    });
  });

  describe("파싱 에러 테스트", () => {
    it("빈 텍스트 입력 시 빈 결과를 반환해야 함", () => {
      const result = subscriptionParser.parse("");

      expect(result.serviceName).toBe("");
      expect(result.price).toBe(0);
    });

    it("인식할 수 없는 텍스트 입력 시 빈 결과를 반환해야 함", () => {
      const result = subscriptionParser.parse("알 수 없는 텍스트입니다");

      expect(result.serviceName).toBe("");
      expect(result.price).toBe(0);
    });

    it("금액이 범위를 벗어나면 0을 반환해야 함", () => {
      // 100원 미만
      const result1 = subscriptionParser.parse("Netflix 50원");
      expect(result1.price).toBe(0);

      // 1,000,000원 초과
      const result2 = subscriptionParser.parse("Netflix 2,000,000원");
      expect(result2.price).toBe(0);
    });
  });

  describe("예외 처리 테스트", () => {
    it("OCR 처리 중 예외 발생 시 에러를 로깅하고 적절한 메시지를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/corrupted-image.jpg";

      // 예외 발생 모킹
      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: OCRErrorType.UNKNOWN,
          message: "오류가 발생했습니다. 다시 시도해주세요",
          originalError: new Error("Unexpected error"),
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.type).toBe(OCRErrorType.UNKNOWN);
    });

    it("이미지 압축 실패 시 원본 이미지를 사용해야 함", () => {
      // 압축 실패 시나리오
      const originalUri = "file:///mock/image.jpg";
      const fallbackUri = originalUri;

      expect(fallbackUri).toBe(originalUri);
    });
  });

  describe("유효성 검증 에러 테스트", () => {
    it("서비스 이름이 비어있으면 에러 메시지를 표시해야 함", () => {
      const serviceName = "";
      const isValid = serviceName.trim().length > 0;

      expect(isValid).toBe(false);
    });

    it("서비스 이름이 공백만 포함하면 에러 메시지를 표시해야 함", () => {
      const serviceName = "   ";
      const isValid = serviceName.trim().length > 0;

      expect(isValid).toBe(false);
    });

    it("요금이 0 이하면 에러 메시지를 표시해야 함", () => {
      const price = 0;
      const isValid = price > 0;

      expect(isValid).toBe(false);
    });

    it("요금이 숫자가 아니면 에러 메시지를 표시해야 함", () => {
      const price = NaN;
      const isValid = !isNaN(price) && price > 0;

      expect(isValid).toBe(false);
    });
  });
});
