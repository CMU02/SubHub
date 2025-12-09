/**
 * useExchangeRate Hook
 * 환율 데이터를 관리하는 커스텀 Hook
 *
 * 기능:
 * - 환율 데이터 fetch (ExchangeRate-API 사용)
 * - AsyncStorage 캐싱 (1시간 TTL)
 * - 로딩 및 에러 상태 관리
 * - 자동 캐시 만료 처리
 * - Fallback 환율 지원
 *
 * @requirements 1.1, 1.2, 4.1, 4.2, 4.3, 4.4, 4.5
 */

import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ExchangeRates,
  ExchangeRateCache,
  STORAGE_KEYS,
  EXCHANGE_RATE_CACHE_TTL,
  FALLBACK_RATES,
} from "../types/Currency";
import { fetchRates } from "../services/exchangeRateService";

/**
 * useExchangeRate Hook 반환 타입
 */
export interface UseExchangeRateReturn {
  /** 현재 환율 데이터 (null이면 아직 로딩 중) */
  rates: ExchangeRates | null;
  /** 로딩 상태 */
  loading: boolean;
  /** 에러 메시지 (null이면 에러 없음) */
  error: string | null;
  /** 환율 데이터 강제 새로고침 함수 */
  refetch: () => Promise<void>;
}

/**
 * 캐시된 환율 데이터 로드
 * @returns 캐시된 환율 데이터 또는 null
 */
async function loadCachedRates(): Promise<ExchangeRates | null> {
  try {
    const cachedData = await AsyncStorage.getItem(
      STORAGE_KEYS.EXCHANGE_RATE_CACHE
    );

    if (!cachedData) {
      return null;
    }

    const cache: ExchangeRateCache = JSON.parse(cachedData);

    // 캐시 만료 확인
    if (Date.now() > cache.expiresAt) {
      console.log("[useExchangeRate] Cache expired");
      return null;
    }

    console.log("[useExchangeRate] Using cached rates");
    return cache.rates;
  } catch (error) {
    console.error("[useExchangeRate] Failed to load cached rates:", error);
    return null;
  }
}

/**
 * 환율 데이터를 캐시에 저장
 * @param rates 저장할 환율 데이터
 */
async function saveCachedRates(rates: ExchangeRates): Promise<void> {
  try {
    const cache: ExchangeRateCache = {
      rates,
      expiresAt: Date.now() + EXCHANGE_RATE_CACHE_TTL,
    };

    await AsyncStorage.setItem(
      STORAGE_KEYS.EXCHANGE_RATE_CACHE,
      JSON.stringify(cache)
    );

    console.log("[useExchangeRate] Rates cached successfully");
  } catch (error) {
    console.error("[useExchangeRate] Failed to cache rates:", error);
    // 캐시 저장 실패는 치명적이지 않으므로 계속 진행
  }
}

/**
 * 환율 데이터를 관리하는 커스텀 Hook
 *
 * 동작 방식:
 * 1. 컴포넌트 마운트 시 캐시된 환율 확인
 * 2. 캐시가 유효하면 사용, 아니면 API 호출
 * 3. API 호출 성공 시 캐시에 저장 (1시간 TTL)
 * 4. API 호출 실패 시 fallback 환율 사용
 *
 * @example
 * ```typescript
 * const { rates, loading, error, refetch } = useExchangeRate();
 *
 * if (loading) {
 *   return <LoadingSpinner />;
 * }
 *
 * if (error) {
 *   return <ErrorMessage message={error} />;
 * }
 *
 * if (rates) {
 *   const krwAmount = usdAmount * rates.USD_KRW;
 * }
 * ```
 *
 * @returns {UseExchangeRateReturn} 환율 데이터와 상태
 */
export function useExchangeRate(): UseExchangeRateReturn {
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * 환율 데이터 가져오기 (캐시 확인 후 필요시 API 호출)
   * @param forceRefresh 캐시를 무시하고 강제로 새로 가져올지 여부
   */
  const fetchExchangeRates = useCallback(
    async (forceRefresh: boolean = false) => {
      try {
        setLoading(true);
        setError(null);

        // 강제 새로고침이 아니면 캐시 확인
        if (!forceRefresh) {
          const cachedRates = await loadCachedRates();
          if (cachedRates) {
            setRates(cachedRates);
            setLoading(false);
            return;
          }
        }

        // 캐시가 없거나 만료되었으면 API 호출
        console.log("[useExchangeRate] Fetching fresh rates from API");
        const freshRates = await fetchRates();

        // 환율 데이터 검증 (0 이하인 경우 fallback 사용)
        if (freshRates.USD_KRW <= 0 || freshRates.USD_JPY <= 0) {
          console.warn(
            "[useExchangeRate] Invalid exchange rates, using fallback"
          );
          setRates(FALLBACK_RATES);
          setError("환율 정보가 유효하지 않아 기본 환율을 사용합니다");
        } else {
          setRates(freshRates);
          // 캐시에 저장
          await saveCachedRates(freshRates);
        }
      } catch (err) {
        console.error("[useExchangeRate] Failed to fetch rates:", err);
        setError("환율 정보를 불러오는데 실패했습니다");

        // 에러 발생 시 fallback 환율 사용
        setRates(FALLBACK_RATES);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * 환율 데이터 강제 새로고침
   */
  const refetch = useCallback(async () => {
    await fetchExchangeRates(true);
  }, [fetchExchangeRates]);

  // 컴포넌트 마운트 시 환율 데이터 로드
  useEffect(() => {
    fetchExchangeRates();
  }, [fetchExchangeRates]);

  return {
    rates,
    loading,
    error,
    refetch,
  };
}

export default useExchangeRate;
