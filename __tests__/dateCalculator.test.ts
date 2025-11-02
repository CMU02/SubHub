import {
  isLeapYear,
  getLastDayOfMonth,
  calculateNextPaymentDate,
  calculateNextNotificationDate,
  formatDateKorean,
  formatDateTimeKorean,
} from "../utils/dateCalculator";

describe("DateCalculator", () => {
  describe("isLeapYear", () => {
    it("윤년 판별 - 4로 나누어떨어지고 100으로 나누어떨어지지 않는 경우", () => {
      expect(isLeapYear(2024)).toBe(true);
      expect(isLeapYear(2020)).toBe(true);
    });

    it("윤년 판별 - 400으로 나누어떨어지는 경우", () => {
      expect(isLeapYear(2000)).toBe(true);
      expect(isLeapYear(2400)).toBe(true);
    });

    it("평년 판별 - 100으로 나누어떨어지지만 400으로 나누어떨어지지 않는 경우", () => {
      expect(isLeapYear(1900)).toBe(false);
      expect(isLeapYear(2100)).toBe(false);
    });

    it("평년 판별 - 4로 나누어떨어지지 않는 경우", () => {
      expect(isLeapYear(2023)).toBe(false);
      expect(isLeapYear(2025)).toBe(false);
    });
  });

  describe("getLastDayOfMonth", () => {
    it("31일까지 있는 달", () => {
      expect(getLastDayOfMonth(2025, 1)).toBe(31); // 1월
      expect(getLastDayOfMonth(2025, 3)).toBe(31); // 3월
      expect(getLastDayOfMonth(2025, 5)).toBe(31); // 5월
      expect(getLastDayOfMonth(2025, 7)).toBe(31); // 7월
      expect(getLastDayOfMonth(2025, 8)).toBe(31); // 8월
      expect(getLastDayOfMonth(2025, 10)).toBe(31); // 10월
      expect(getLastDayOfMonth(2025, 12)).toBe(31); // 12월
    });

    it("30일까지 있는 달", () => {
      expect(getLastDayOfMonth(2025, 4)).toBe(30); // 4월
      expect(getLastDayOfMonth(2025, 6)).toBe(30); // 6월
      expect(getLastDayOfMonth(2025, 9)).toBe(30); // 9월
      expect(getLastDayOfMonth(2025, 11)).toBe(30); // 11월
    });

    it("2월 - 평년", () => {
      expect(getLastDayOfMonth(2023, 2)).toBe(28);
      expect(getLastDayOfMonth(2025, 2)).toBe(28);
    });

    it("2월 - 윤년", () => {
      expect(getLastDayOfMonth(2024, 2)).toBe(29);
      expect(getLastDayOfMonth(2020, 2)).toBe(29);
    });
  });

  describe("calculateNextPaymentDate", () => {
    it("결제일이 아직 오지 않은 경우 - 이번 달 반환", () => {
      const referenceDate = new Date(2025, 0, 10); // 2025년 1월 10일
      const result = calculateNextPaymentDate(15, referenceDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(0); // 1월
      expect(result.getDate()).toBe(15);
    });

    it("결제일이 이미 지난 경우 - 다음 달 반환", () => {
      const referenceDate = new Date(2025, 0, 20); // 2025년 1월 20일
      const result = calculateNextPaymentDate(15, referenceDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(15);
    });

    it("결제일이 오늘인 경우 - 다음 달 반환", () => {
      const referenceDate = new Date(2025, 0, 15); // 2025년 1월 15일
      const result = calculateNextPaymentDate(15, referenceDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(15);
    });

    it("결제일이 31일이고 해당 월이 30일까지인 경우", () => {
      const referenceDate = new Date(2025, 3, 1); // 2025년 4월 1일
      const result = calculateNextPaymentDate(31, referenceDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(3); // 4월
      expect(result.getDate()).toBe(30); // 4월은 30일까지
    });

    it("결제일이 31일이고 2월인 경우 - 평년", () => {
      const referenceDate = new Date(2025, 1, 1); // 2025년 2월 1일
      const result = calculateNextPaymentDate(31, referenceDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(28); // 2025년은 평년
    });

    it("결제일이 31일이고 2월인 경우 - 윤년", () => {
      const referenceDate = new Date(2024, 1, 1); // 2024년 2월 1일
      const result = calculateNextPaymentDate(31, referenceDate);

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(29); // 2024년은 윤년
    });

    it("12월에서 다음 달로 넘어가는 경우", () => {
      const referenceDate = new Date(2025, 11, 20); // 2025년 12월 20일
      const result = calculateNextPaymentDate(15, referenceDate);

      expect(result.getFullYear()).toBe(2026);
      expect(result.getMonth()).toBe(0); // 1월
      expect(result.getDate()).toBe(15);
    });
  });

  describe("calculateNextNotificationDate", () => {
    it("알림 날짜가 아직 오지 않은 경우", () => {
      const referenceDate = new Date(2025, 0, 10, 8, 0); // 2025년 1월 10일 8시
      const result = calculateNextNotificationDate(
        15, // 결제일: 15일
        1, // 1일 전 알림
        9, // 오전 9시
        referenceDate
      );

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(0); // 1월
      expect(result.getDate()).toBe(14); // 15일 - 1일 = 14일
      expect(result.getHours()).toBe(9);
    });

    it("알림 날짜가 이미 지난 경우 - 다음 달 알림 반환", () => {
      const referenceDate = new Date(2025, 0, 15, 10, 0); // 2025년 1월 15일 10시
      const result = calculateNextNotificationDate(
        15, // 결제일: 15일
        1, // 1일 전 알림
        9, // 오전 9시
        referenceDate
      );

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(14); // 15일 - 1일 = 14일
      expect(result.getHours()).toBe(9);
    });

    it("3일 전 알림 설정", () => {
      const referenceDate = new Date(2025, 0, 10); // 2025년 1월 10일
      const result = calculateNextNotificationDate(
        20, // 결제일: 20일
        3, // 3일 전 알림
        9, // 오전 9시
        referenceDate
      );

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(0); // 1월
      expect(result.getDate()).toBe(17); // 20일 - 3일 = 17일
      expect(result.getHours()).toBe(9);
    });

    it("결제일이 31일이고 2월인 경우", () => {
      const referenceDate = new Date(2025, 1, 1); // 2025년 2월 1일
      const result = calculateNextNotificationDate(
        31, // 결제일: 31일
        1, // 1일 전 알림
        9, // 오전 9시
        referenceDate
      );

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // 2월
      expect(result.getDate()).toBe(27); // 28일 - 1일 = 27일
      expect(result.getHours()).toBe(9);
    });

    it("다양한 알림 시간 설정", () => {
      const referenceDate = new Date(2025, 0, 10); // 2025년 1월 10일

      // 오전 6시
      const result1 = calculateNextNotificationDate(15, 1, 6, referenceDate);
      expect(result1.getHours()).toBe(6);

      // 정오 12시
      const result2 = calculateNextNotificationDate(15, 1, 12, referenceDate);
      expect(result2.getHours()).toBe(12);

      // 오후 9시
      const result3 = calculateNextNotificationDate(15, 1, 21, referenceDate);
      expect(result3.getHours()).toBe(21);
    });
  });

  describe("formatDateKorean", () => {
    it("날짜를 한국어 형식으로 포맷", () => {
      const date = new Date(2025, 0, 15); // 2025년 1월 15일
      expect(formatDateKorean(date)).toBe("2025년 1월 15일");
    });

    it("한 자리 월과 일", () => {
      const date = new Date(2025, 0, 5); // 2025년 1월 5일
      expect(formatDateKorean(date)).toBe("2025년 1월 5일");
    });

    it("두 자리 월과 일", () => {
      const date = new Date(2025, 11, 31); // 2025년 12월 31일
      expect(formatDateKorean(date)).toBe("2025년 12월 31일");
    });
  });

  describe("formatDateTimeKorean", () => {
    it("날짜와 시간을 한국어 형식으로 포맷", () => {
      const date = new Date(2025, 0, 15, 9, 0); // 2025년 1월 15일 9시
      expect(formatDateTimeKorean(date)).toBe("2025년 1월 15일 9시");
    });

    it("오전 시간", () => {
      const date = new Date(2025, 0, 15, 6, 30); // 2025년 1월 15일 6시 30분
      expect(formatDateTimeKorean(date)).toBe("2025년 1월 15일 6시");
    });

    it("오후 시간", () => {
      const date = new Date(2025, 0, 15, 21, 45); // 2025년 1월 15일 21시 45분
      expect(formatDateTimeKorean(date)).toBe("2025년 1월 15일 21시");
    });

    it("자정", () => {
      const date = new Date(2025, 0, 15, 0, 0); // 2025년 1월 15일 0시
      expect(formatDateTimeKorean(date)).toBe("2025년 1월 15일 0시");
    });
  });
});
