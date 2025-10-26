/**
 * 날짜 계산 유틸리티
 * 구독 결제일 기반 알림 날짜 계산 로직
 */

/**
 * 윤년 여부 확인
 * @param year 연도
 * @returns 윤년이면 true, 아니면 false
 */
export function isLeapYear(year: number): boolean {
  // 4로 나누어떨어지고, 100으로 나누어떨어지지 않거나, 400으로 나누어떨어지면 윤년
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * 특정 월의 마지막 날짜 반환
 * @param year 연도
 * @param month 월 (1-12)
 * @returns 해당 월의 마지막 날짜
 */
export function getLastDayOfMonth(year: number, month: number): number {
  // 다음 달 0일 = 이번 달 마지막 날
  return new Date(year, month, 0).getDate();
}

/**
 * 다음 결제일 계산
 * @param paymentDay 결제일 (1-31)
 * @param referenceDate 기준 날짜 (기본값: 현재 날짜)
 * @returns 다음 결제일
 */
export function calculateNextPaymentDate(
  paymentDay: number,
  referenceDate: Date = new Date()
): Date {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  let year = today.getFullYear();
  let month = today.getMonth() + 1; // 0-11 -> 1-12
  let day = paymentDay;

  // 현재 월의 마지막 날짜
  const lastDayOfCurrentMonth = getLastDayOfMonth(year, month);

  // 결제일이 현재 월의 마지막 날보다 크면, 마지막 날로 조정
  if (paymentDay > lastDayOfCurrentMonth) {
    day = lastDayOfCurrentMonth;
  }

  // 다음 결제일 생성
  let nextPaymentDate = new Date(year, month - 1, day);
  nextPaymentDate.setHours(0, 0, 0, 0);

  // 이미 지났으면 다음 달로
  if (nextPaymentDate <= today) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }

    const lastDayOfNextMonth = getLastDayOfMonth(year, month);
    day = paymentDay > lastDayOfNextMonth ? lastDayOfNextMonth : paymentDay;

    nextPaymentDate = new Date(year, month - 1, day);
    nextPaymentDate.setHours(0, 0, 0, 0);
  }

  return nextPaymentDate;
}

/**
 * 알림 발송 날짜 계산
 * @param paymentDay 결제일 (1-31)
 * @param daysBeforePayment 결제일 며칠 전에 알림을 보낼지 (1-7)
 * @param notificationTime 알림 시간 (0-23)
 * @param referenceDate 기준 날짜 (기본값: 현재 날짜)
 * @returns 알림 발송 날짜 및 시간
 */
export function calculateNextNotificationDate(
  paymentDay: number,
  daysBeforePayment: number,
  notificationTime: number,
  referenceDate: Date = new Date()
): Date {
  // 다음 결제일 계산
  const nextPaymentDate = calculateNextPaymentDate(paymentDay, referenceDate);

  // 알림 날짜 = 결제일 - daysBeforePayment
  const notificationDate = new Date(nextPaymentDate);
  notificationDate.setDate(notificationDate.getDate() - daysBeforePayment);
  notificationDate.setHours(notificationTime, 0, 0, 0);

  // 알림 날짜가 이미 지났으면 다음 달 결제일 기준으로 재계산
  const now = new Date(referenceDate);
  if (notificationDate <= now) {
    // 다음 달 결제일 계산
    let year = nextPaymentDate.getFullYear();
    let month = nextPaymentDate.getMonth() + 2; // 다음 달 (0-based이므로 +2)
    if (month > 12) {
      month = 1;
      year += 1;
    }

    const lastDayOfMonth = getLastDayOfMonth(year, month);
    const day = paymentDay > lastDayOfMonth ? lastDayOfMonth : paymentDay;

    const nextMonthPaymentDate = new Date(year, month - 1, day);
    nextMonthPaymentDate.setHours(0, 0, 0, 0);

    const nextMonthNotificationDate = new Date(nextMonthPaymentDate);
    nextMonthNotificationDate.setDate(
      nextMonthNotificationDate.getDate() - daysBeforePayment
    );
    nextMonthNotificationDate.setHours(notificationTime, 0, 0, 0);

    return nextMonthNotificationDate;
  }

  return notificationDate;
}

/**
 * 날짜를 한국어 형식으로 포맷
 * @param date 날짜
 * @returns "YYYY년 MM월 DD일" 형식의 문자열
 */
export function formatDateKorean(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${year}년 ${month}월 ${day}일`;
}

/**
 * 날짜와 시간을 한국어 형식으로 포맷
 * @param date 날짜
 * @returns "YYYY년 MM월 DD일 HH시" 형식의 문자열
 */
export function formatDateTimeKorean(date: Date): string {
  const dateStr = formatDateKorean(date);
  const hour = date.getHours();
  return `${dateStr} ${hour}시`;
}
