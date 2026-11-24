/**
 * AsyncStorage 캐싱 레이어
 * - 메모리 캐시로 AsyncStorage 읽기 최소화
 * - 앱 실행 중에는 캐시된 값 사용
 * - 변경 시에만 AsyncStorage 업데이트
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

type CacheValue = string | null;

class StorageCache {
  private static instance: StorageCache | null = null;
  private cache: Map<string, CacheValue> = new Map();
  private pendingWrites: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private initialized: Set<string> = new Set();

  // 쓰기 지연 시간 (ms) - 연속 쓰기 최적화
  private readonly WRITE_DELAY = 100;

  private constructor() {}

  /**
   * 싱글톤 인스턴스 반환
   */
  static getInstance(): StorageCache {
    if (!StorageCache.instance) {
      StorageCache.instance = new StorageCache();
    }
    return StorageCache.instance;
  }

  /**
   * 값 읽기 (캐시 우선)
   * @param key - 저장소 키
   * @returns 저장된 값 또는 null
   */
  async get(key: string): Promise<CacheValue> {
    // 캐시에 있으면 즉시 반환
    if (this.cache.has(key)) {
      return this.cache.get(key) ?? null;
    }

    // 캐시에 없으면 AsyncStorage에서 읽기
    try {
      const value = await AsyncStorage.getItem(key);
      this.cache.set(key, value);
      this.initialized.add(key);
      return value;
    } catch (error) {
      console.error(`[StorageCache] 읽기 오류 (${key}):`, error);
      return null;
    }
  }

  /**
   * 값 쓰기 (캐시 + 지연 저장)
   * @param key - 저장소 키
   * @param value - 저장할 값
   */
  async set(key: string, value: string): Promise<void> {
    // 캐시 즉시 업데이트
    this.cache.set(key, value);

    // 기존 대기 중인 쓰기 취소
    const pendingTimeout = this.pendingWrites.get(key);
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
    }

    // 지연 쓰기 예약 (연속 쓰기 최적화)
    const timeout = setTimeout(async () => {
      try {
        await AsyncStorage.setItem(key, value);
        this.pendingWrites.delete(key);
        if (__DEV__) {
          console.log(`[StorageCache] 저장 완료: ${key}`);
        }
      } catch (error) {
        console.error(`[StorageCache] 쓰기 오류 (${key}):`, error);
      }
    }, this.WRITE_DELAY);

    this.pendingWrites.set(key, timeout);
  }

  /**
   * 값 즉시 쓰기 (지연 없이)
   * @param key - 저장소 키
   * @param value - 저장할 값
   */
  async setImmediate(key: string, value: string): Promise<void> {
    // 캐시 업데이트
    this.cache.set(key, value);

    // 대기 중인 쓰기 취소
    const pendingTimeout = this.pendingWrites.get(key);
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      this.pendingWrites.delete(key);
    }

    // 즉시 저장
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.error(`[StorageCache] 즉시 쓰기 오류 (${key}):`, error);
    }
  }

  /**
   * 여러 값 한 번에 읽기
   * @param keys - 저장소 키 배열
   * @returns 키-값 맵
   */
  async getMultiple(keys: string[]): Promise<Map<string, CacheValue>> {
    const result = new Map<string, CacheValue>();
    const uncachedKeys: string[] = [];

    // 캐시된 값 먼저 수집
    for (const key of keys) {
      if (this.cache.has(key)) {
        result.set(key, this.cache.get(key) ?? null);
      } else {
        uncachedKeys.push(key);
      }
    }

    // 캐시에 없는 값만 AsyncStorage에서 읽기
    if (uncachedKeys.length > 0) {
      try {
        const pairs = await AsyncStorage.multiGet(uncachedKeys);
        for (const [key, value] of pairs) {
          this.cache.set(key, value);
          this.initialized.add(key);
          result.set(key, value);
        }
      } catch (error) {
        console.error("[StorageCache] 다중 읽기 오류:", error);
      }
    }

    return result;
  }

  /**
   * 여러 값 한 번에 쓰기
   * @param entries - [키, 값] 배열
   */
  async setMultiple(entries: [string, string][]): Promise<void> {
    // 캐시 업데이트
    for (const [key, value] of entries) {
      this.cache.set(key, value);
    }

    // AsyncStorage에 저장
    try {
      await AsyncStorage.multiSet(entries);
    } catch (error) {
      console.error("[StorageCache] 다중 쓰기 오류:", error);
    }
  }

  /**
   * 값 삭제
   * @param key - 저장소 키
   */
  async remove(key: string): Promise<void> {
    this.cache.delete(key);
    this.initialized.delete(key);

    // 대기 중인 쓰기 취소
    const pendingTimeout = this.pendingWrites.get(key);
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      this.pendingWrites.delete(key);
    }

    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`[StorageCache] 삭제 오류 (${key}):`, error);
    }
  }

  /**
   * 캐시 초기화 여부 확인
   * @param key - 저장소 키
   */
  isInitialized(key: string): boolean {
    return this.initialized.has(key);
  }

  /**
   * 캐시에서 값 가져오기 (동기)
   * 초기화되지 않은 경우 undefined 반환
   * @param key - 저장소 키
   */
  getCached(key: string): CacheValue | undefined {
    if (!this.initialized.has(key)) {
      return undefined;
    }
    return this.cache.get(key) ?? null;
  }

  /**
   * 모든 대기 중인 쓰기 즉시 실행
   */
  async flush(): Promise<void> {
    const promises: Promise<void>[] = [];

    for (const [key, timeout] of this.pendingWrites) {
      clearTimeout(timeout);
      const value = this.cache.get(key);
      if (value !== undefined && value !== null) {
        promises.push(AsyncStorage.setItem(key, value));
      }
    }

    this.pendingWrites.clear();
    await Promise.all(promises);
  }

  /**
   * 캐시 클리어 (테스트용)
   */
  clearCache(): void {
    this.cache.clear();
    this.initialized.clear();
    for (const timeout of this.pendingWrites.values()) {
      clearTimeout(timeout);
    }
    this.pendingWrites.clear();
  }
}

export default StorageCache;
