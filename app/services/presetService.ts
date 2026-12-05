// 인기 서비스 목록 기기 저장본(캐시). 사용자 데이터가 아니므로 읽기·쓰기 실패는 조용히 넘김
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PresetCatalog } from "@subhub/shared";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { parseCachedCatalog } from "../domain/presets";

/**
 * 저장본을 읽어 parseCachedCatalog로 검사함.
 * 없거나, JSON이 깨졌거나, 모양이 다르거나(예: 이전 버전), 일부만 남거나 비었으면 null
 * → 저장본이 없는 것으로 보고 새로 받음 (버전이 같아도 새 목록으로 바꿈)
 */
export async function loadCachedCatalog(): Promise<PresetCatalog | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PRESET_CATALOG);
    if (raw == null) return null;
    return parseCachedCatalog(JSON.parse(raw));
  } catch (error) {
    if (__DEV__) console.warn("[presetService] 저장본을 읽지 못함:", error);
    return null;
  }
}

/** 받은 목록을 저장함. 실패해도 다음에 다시 받으면 되므로 예외를 올리지 않음 */
export async function saveCachedCatalog(catalog: PresetCatalog): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PRESET_CATALOG, JSON.stringify(catalog));
  } catch (error) {
    if (__DEV__) console.warn("[presetService] 저장본을 쓰지 못함:", error);
  }
}
