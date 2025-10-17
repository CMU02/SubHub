import { ParsedSubscription } from "../types/Subscription";

/**
 * 주요 구독 서비스 키워드 리스트
 * 대소문자 구분 없이 매칭하며, 한글/영문 모두 지원
 */
const SUBSCRIPTION_SERVICES = [
  // 스트리밍 서비스
  { keywords: ["netflix", "넷플릭스"], name: "Netflix" },
  {
    keywords: ["youtube premium", "유튜브 프리미엄", "유튜브프리미엄"],
    name: "YouTube Premium",
  },
  {
    keywords: ["disney", "디즈니", "디즈니플러스", "disney+"],
    name: "Disney+",
  },
  { keywords: ["wavve", "웨이브"], name: "Wavve" },
  { keywords: ["tving", "티빙"], name: "TVING" },
  { keywords: ["watcha", "왓챠"], name: "Watcha" },

  // 음악 서비스
  { keywords: ["spotify", "스포티파이"], name: "Spotify" },
  { keywords: ["apple music", "애플뮤직", "애플 뮤직"], name: "Apple Music" },
  { keywords: ["melon", "멜론"], name: "Melon" },
  { keywords: ["genie", "지니", "지니뮤직"], name: "Genie Music" },
  { keywords: ["flo", "플로"], name: "FLO" },
  {
    keywords: ["youtube music", "유튜브뮤직", "유튜브 뮤직"],
    name: "YouTube Music",
  },

  // 쇼핑/배송 서비스
  {
    keywords: ["coupang wow", "쿠팡 와우", "쿠팡와우", "쿠팡"],
    name: "Coupang Wow",
  },
  { keywords: ["ssg", "쓱"], name: "SSG.com" },
  { keywords: ["11번가", "11st"], name: "11번가" },

  // 클라우드/생산성
  { keywords: ["icloud", "아이클라우드"], name: "iCloud" },
  { keywords: ["google one", "구글원", "구글 원"], name: "Google One" },
  { keywords: ["dropbox", "드롭박스"], name: "Dropbox" },
  { keywords: ["notion", "노션"], name: "Notion" },
  {
    keywords: ["microsoft 365", "office 365", "오피스365", "마이크로소프트365"],
    name: "Microsoft 365",
  },

  // 기타 서비스
  {
    keywords: ["naver plus", "네이버플러스", "네이버 플러스"],
    name: "Naver Plus",
  },
  { keywords: ["kakao", "카카오"], name: "Kakao" },
  { keywords: ["adobe", "어도비"], name: "Adobe" },
  { keywords: ["chatgpt", "챗gpt", "chat gpt"], name: "ChatGPT" },
];

/**
 * 구독 정보 파서 서비스
 * OCR로 추출된 텍스트에서 서비스 이름과 금액을 파싱합니다
 */
class SubscriptionParser {
  /**
   * 텍스트에서 구독 정보를 파싱합니다
   * @param text OCR로 추출된 텍스트
   * @returns 파싱된 구독 정보 (서비스 이름, 금액, 통화)
   */
  parse(text: string): ParsedSubscription {
    const serviceName = this.parseServiceName(text);
    const price = this.parsePrice(text);
    const currency = this.parseCurrency(text);

    return {
      serviceName,
      price,
      currency,
    };
  }

  /**
   * 텍스트에서 서비스 이름을 추출합니다
   * @param text 입력 텍스트
   * @returns 파싱된 서비스 이름 (찾지 못한 경우 빈 문자열)
   */
  private parseServiceName(text: string): string {
    if (!text || text.trim().length === 0) {
      return "";
    }

    // 텍스트를 소문자로 변환하여 대소문자 무시
    const normalizedText = text.toLowerCase();

    // 각 서비스에 대해 매칭 시도
    const matches: Array<{
      service: string;
      confidence: number;
      position: number;
    }> = [];

    for (const service of SUBSCRIPTION_SERVICES) {
      for (const keyword of service.keywords) {
        const keywordLower = keyword.toLowerCase();

        // 키워드가 텍스트에 포함되어 있는지 확인 (공백 허용)
        const index = normalizedText.indexOf(keywordLower);

        if (index !== -1) {
          // 신뢰도 계산: 키워드 길이가 길수록, 텍스트 앞쪽에 있을수록 높은 신뢰도
          const lengthScore = keyword.length / 20; // 최대 20자 기준
          const positionScore = 1 - index / normalizedText.length; // 앞쪽에 있을수록 높은 점수
          const confidence = lengthScore * 0.7 + positionScore * 0.3;

          matches.push({
            service: service.name,
            confidence,
            position: index,
          });

          // 같은 서비스의 다른 키워드는 확인하지 않음
          break;
        }
      }
    }

    // 매칭된 서비스가 없으면 빈 문자열 반환
    if (matches.length === 0) {
      return "";
    }

    // 신뢰도가 가장 높은 서비스 선택
    matches.sort((a, b) => b.confidence - a.confidence);
    return matches[0].service;
  }

  /**
   * 텍스트에서 금액을 추출합니다
   * @param text 입력 텍스트
   * @returns 파싱된 금액 문자열 (찾지 못한 경우 빈 문자열)
   */
  private parsePrice(text: string): string {
    if (!text || text.trim().length === 0) {
      return "";
    }

    // 금액 패턴 정규식
    // 지원 형식: "17,000원", "₩9,900", "$9.99", "USD 12.99", "9900원", "9,900 KRW" 등
    const pricePatterns = [
      // 한국 원화 패턴 (쉼표 포함/미포함)
      /(\d{1,3}(?:,\d{3})+|\d+)\s*원/g,
      /₩\s*(\d{1,3}(?:,\d{3})+|\d+)/g,
      /(\d{1,3}(?:,\d{3})+|\d+)\s*KRW/gi,
      /KRW\s*(\d{1,3}(?:,\d{3})+|\d+)/gi,

      // 달러 패턴
      /\$\s*(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d{2})?)/g,
      /USD\s*(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d{2})?)/gi,
      /(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d{2})?)\s*USD/gi,
    ];

    const foundPrices: Array<{ value: number; text: string }> = [];

    // 모든 패턴으로 금액 추출 시도
    for (const pattern of pricePatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const priceStr = match[1];

        // 숫자 값 계산 (유효성 검증용)
        const cleanedPrice = priceStr.replace(/[,\.]/g, "");
        const priceValue = parseInt(cleanedPrice, 10);

        // 유효한 금액인지 확인 (100원 이상, 1,000,000원 이하)
        if (!isNaN(priceValue) && priceValue >= 100 && priceValue <= 1000000) {
          foundPrices.push({
            value: priceValue,
            text: priceStr, // 원본 텍스트 그대로 저장
          });
        }
      }
    }

    // 금액을 찾지 못한 경우
    if (foundPrices.length === 0) {
      return "";
    }

    // 여러 금액이 발견된 경우 가장 큰 값의 원본 텍스트 반환
    foundPrices.sort((a, b) => b.value - a.value);
    return foundPrices[0].text;
  }

  /**
   * 텍스트에서 통화를 추출합니다
   * @param text 입력 텍스트
   * @returns 파싱된 통화 코드 (찾지 못한 경우 "KRW")
   */
  private parseCurrency(text: string): string {
    if (!text || text.trim().length === 0) {
      return "KRW";
    }

    // 통화 패턴 정의
    const currencyPatterns = [
      // 한국 원화
      { pattern: /원|KRW|₩/i, currency: "KRW" },
      // 미국 달러
      { pattern: /달러|USD|\$|dollar/i, currency: "USD" },
      // 유로
      { pattern: /유로|EUR|€|euro/i, currency: "EUR" },
      // 일본 엔
      { pattern: /엔|JPY|¥|yen/i, currency: "JPY" },
    ];

    // 각 통화 패턴 확인
    for (const { pattern, currency } of currencyPatterns) {
      if (pattern.test(text)) {
        return currency;
      }
    }

    // 기본값: 한국 원화
    return "KRW";
  }
}

// 싱글톤 인스턴스 export
export default new SubscriptionParser();
