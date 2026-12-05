// 인기 서비스 목록 기기 저장본(캐시). 사용자 데이터가 아니므로 읽기·쓰기 실패는 조용히 넘김
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { type CachedCatalog, readCachedCatalog } from "../domain/presets";

/**
 * 저장본(받은 원본)을 읽어 readCachedCatalog로 검사함.
 * 없거나, JSON이 깨졌거나, 모양이 다르거나(예: 이전 버전), 남은 서비스가 없으면 null → 새로 받음.
 * 일부만 읽히면 complete가 false → 보여 주되 버전이 같아도 새 목록으로 바꿈 (shouldReplaceCatalog)
 */
export async function loadCachedCatalog(): Promise<CachedCatalog | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PRESET_CATALOG);
    if (raw == null) return null;
    return readCachedCatalog(JSON.parse(raw));
  } catch (error) {
    if (__DEV__) console.warn("[presetService] 저장본을 읽지 못함:", error);
    return null;
  }
}

/**
 * 받은 응답 원본을 그대로 저장함 (걸러 낸 목록이 아님: 이 빌드가 모르는 행도 남겨 새 빌드가 읽게 함).
 * 실패해도 다음에 다시 받으면 되므로 예외를 올리지 않음
 */
export async function saveCachedCatalog(raw: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PRESET_CATALOG, JSON.stringify(raw));
  } catch (error) {
    if (__DEV__) console.warn("[presetService] 저장본을 쓰지 못함:", error);
  }
}
