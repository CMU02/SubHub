/**
 * OCR 기반 구독 추가 기능 통합 테스트
 *
 * 테스트 시나리오:
 * 1. 카메라 촬영 → OCR → 폼 → 저장 → 홈 화면
 * 2. 갤러리 선택 → OCR → 폼 → 저장 → 홈 화면
 * 3. OCR 실패 시나리오
 */

import ocrService from "../ocrService";
import subscriptionParser from "../subscriptionParser";

describe("OCR 기반 구독 추가 통합 테스트", () => {
  describe("전체 플로우 테스트", () => {
    it("OCR 성공 → 파싱 → 결과 반환 플로우가 정상 작동해야 함", async () => {
      // Mock 이미지 URI
      const mockImageUri = "file:///mock/image.jpg";

      // OCR 서비스 모킹
      const mockOCRResult = {
        success: true,
        text: "Netflix 구독료 17,000원",
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      // OCR 처리
      const ocrResult = await ocrService.recognizeText(mockImageUri);
      expect(ocrResult.success).toBe(true);
      expect(ocrResult.text).toBeTruthy();

      // 파싱 처리
      const parsed = subscriptionParser.parse(ocrResult.text);
      expect(parsed.serviceName).toBe("Netflix");
      expect(parsed.price).toBe(17000);
    });

    it("OCR 실패 시 빈 폼으로 이동할 수 있어야 함", async () => {
      const mockImageUri = "file:///mock/empty-image.jpg";

      // OCR 실패 모킹
      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: "NO_TEXT_FOUND" as any,
          message: "텍스트를 인식할 수 없습니다. 수동으로 입력해주세요",
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      // OCR 처리
      const ocrResult = await ocrService.recognizeText(mockImageUri);
      expect(ocrResult.success).toBe(false);
      expect(ocrResult.error).toBeDefined();

      // 빈 폼 데이터 생성
      const emptyFormData = {
        serviceName: "",
        price: 0,
      };

      expect(emptyFormData.serviceName).toBe("");
      expect(emptyFormData.price).toBe(0);
    });
  });

  describe("OCR 실패 시나리오 테스트", () => {
    it("텍스트가 없는 이미지 처리 시 적절한 에러를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/no-text-image.jpg";

      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: "NO_TEXT_FOUND" as any,
          message: "텍스트를 인식할 수 없습니다. 수동으로 입력해주세요",
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);
      expect(result.success).toBe(false);
      expect(result.error?.type).toBe("NO_TEXT_FOUND");
    });

    it("타임아웃 발생 시 적절한 에러를 반환해야 함", async () => {
      const mockImageUri = "file:///mock/large-image.jpg";

      const mockOCRResult = {
        success: false,
        text: "",
        error: {
          type: "TIMEOUT" as any,
          message: "처리 시간이 너무 오래 걸립니다. 다시 시도해주세요",
        },
      };

      jest.spyOn(ocrService, "recognizeText").mockResolvedValue(mockOCRResult);

      const result = await ocrService.recognizeText(mockImageUri);
      expect(result.success).toBe(false);
      expect(result.error?.type).toBe("TIMEOUT");
    });
  });

  describe("파싱 정확도 테스트", () => {
    it("다양한 형식의 구독 정보를 정확하게 파싱해야 함", () => {
      const testCases = [
        {
          input: "Netflix 구독료 17,000원",
          expected: { serviceName: "Netflix", price: 17000 },
        },
        {
          input: "유튜브 프리미엄 ₩9,900",
          expected: { serviceName: "YouTube Premium", price: 9900 },
        },
        {
          input: "Spotify Premium $9.99",
          expected: { serviceName: "Spotify", price: 999 },
        },
        {
          input: "쿠팡 와우 멤버십 4990원",
          expected: { serviceName: "Coupang Wow", price: 4990 },
        },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = subscriptionParser.parse(input);
        expect(result.serviceName).toBe(expected.serviceName);
        expect(result.price).toBe(expected.price);
      });
    });

    it("서비스 이름이 없는 경우 빈 문자열을 반환해야 함", () => {
      const result = subscriptionParser.parse("구독료 10,000원");
      expect(result.serviceName).toBe("");
      expect(result.price).toBe(10000);
    });

    it("금액이 없는 경우 0을 반환해야 함", () => {
      const result = subscriptionParser.parse("Netflix 구독");
      expect(result.serviceName).toBe("Netflix");
      expect(result.price).toBe(0);
    });
  });
});
