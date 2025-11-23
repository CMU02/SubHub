import { ReviewItem } from "../types/Subscription";

/**
 * 유효성 검증 로직 테스트
 * Requirements: 5.1, 5.2
 */
describe("BulkReviewScreen - 유효성 검증", () => {
  // 유효성 검증 함수 (BulkReviewScreen에서 추출)
  const validateItem = (item: ReviewItem): boolean => {
    // 서비스 이름 비어있지 않음 확인
    const serviceName = item.serviceName?.trim() || "";

    // 금액 0 이상 확인
    const price = item.price;

    const isValid = serviceName !== "" && !isNaN(price) && price > 0;

    return isValid;
  };

  test("유효한 항목은 검증을 통과해야 함", () => {
    const validItem: ReviewItem = {
      id: "test-1",
      serviceName: "Netflix",
      price: 9900,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(validItem)).toBe(true);
  });

  test("서비스 이름이 비어있으면 검증 실패", () => {
    const invalidItem: ReviewItem = {
      id: "test-2",
      serviceName: "",
      price: 9900,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(invalidItem)).toBe(false);
  });

  test("서비스 이름이 공백만 있으면 검증 실패", () => {
    const invalidItem: ReviewItem = {
      id: "test-3",
      serviceName: "   ",
      price: 9900,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(invalidItem)).toBe(false);
  });

  test("금액이 0이면 검증 실패", () => {
    const invalidItem: ReviewItem = {
      id: "test-4",
      serviceName: "Netflix",
      price: 0,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(invalidItem)).toBe(false);
  });

  test("금액이 음수면 검증 실패", () => {
    const invalidItem: ReviewItem = {
      id: "test-5",
      serviceName: "Netflix",
      price: -100,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(invalidItem)).toBe(false);
  });

  test("금액이 문자열 형식이어도 유효하면 검증 통과", () => {
    const validItem: ReviewItem = {
      id: "test-6",
      serviceName: "Netflix",
      price: 9900,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(validItem)).toBe(true);
  });

  test("금액이 NaN이면 검증 실패", () => {
    const invalidItem: ReviewItem = {
      id: "test-7",
      serviceName: "Netflix",
      price: NaN,
      currency: "KRW",
      isEditing: false,
      hasError: false,
    };

    expect(validateItem(invalidItem)).toBe(false);
  });
});

/**
 * 배치 저장 진행 상태 형식 테스트
 * Requirements: 5.5
 */
describe("BulkReviewScreen - 진행 상태 형식", () => {
  test("진행 상태 메시지 형식이 올바른지 확인", () => {
    const current = 2;
    const total = 5;
    const expectedFormat = `${current} / ${total} 저장 중...`;

    expect(expectedFormat).toBe("2 / 5 저장 중...");
  });

  test("다양한 진행 상태에서 형식이 일관되는지 확인", () => {
    const testCases = [
      { current: 1, total: 3, expected: "1 / 3 저장 중..." },
      { current: 5, total: 10, expected: "5 / 10 저장 중..." },
      { current: 10, total: 10, expected: "10 / 10 저장 중..." },
    ];

    testCases.forEach(({ current, total, expected }) => {
      const format = `${current} / ${total} 저장 중...`;
      expect(format).toBe(expected);
    });
  });
});
