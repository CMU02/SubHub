// 인기 서비스 목록: 저장본을 먼저 보여 주고, 서버에서 새로 받아 버전이 바뀌었거나
// 저장본이 일부만 읽혔으면 바꿔 저장함 (저장본은 받은 원본 그대로)
import type { PresetCatalog } from "@subhub/shared";
import { useCallback, useEffect, useState } from "react";
import { shouldReplaceCatalog } from "../domain/presets";
import { fetchPresetCatalog } from "../services/presetApi";
import { loadCachedCatalog, saveCachedCatalog } from "../services/presetService";

/**
 * - loading: 저장본 없이 받는 중
 * - refreshing: 저장본을 보여 주면서 받는 중
 * - ready: 보여 줄 목록이 있음
 * - error: 받기에 실패했고 저장본도 없음
 */
export type PresetCatalogStatus = "loading" | "ready" | "refreshing" | "error";

export interface UsePresetCatalogReturn {
  status: PresetCatalogStatus;
  catalog: PresetCatalog | null;
  /** 처음부터 다시 받음 (오류 화면의 [다시 시도]) */
  retry: () => void;
}

type DevSample = typeof import("../screens/preset-list/devSample");

// 개발 빌드: 서버 없이 샘플 목록을 쓰는 스위치 (screens/preset-list/devSample.ts). 샘플은 저장본에 쓰지 않음
const DEV: DevSample | null = __DEV__ ? require("../screens/preset-list/devSample") : null;
const devSampleCatalog = (): PresetCatalog | null =>
  DEV?.DEV_USE_SAMPLE_CATALOG ? DEV.DEV_SAMPLE_CATALOG : null;

interface CatalogState {
  status: PresetCatalogStatus;
  catalog: PresetCatalog | null;
}

export function usePresetCatalog(): UsePresetCatalogReturn {
  const [state, setState] = useState<CatalogState>(() => {
    const sample = devSampleCatalog();
    return sample ? { status: "ready", catalog: sample } : { status: "loading", catalog: null };
  });
  // 바뀌면 처음부터 다시 받음
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt는 retry로 다시 받기 위한 트리거
  useEffect(() => {
    const sample = devSampleCatalog();
    if (sample) {
      setState({ status: "ready", catalog: sample });
      return;
    }

    // 화면을 떠났거나 다시 시도로 새 요청이 시작되면 이전 결과는 화면에 반영하지 않음
    let cancelled = false;

    const run = async () => {
      const cached = await loadCachedCatalog();
      if (cancelled) return;
      setState({ status: cached ? "refreshing" : "loading", catalog: cached?.catalog ?? null });

      const fresh = await fetchPresetCatalog();
      if (fresh && shouldReplaceCatalog(cached, fresh.catalog)) {
        // 화면을 떠났어도 저장은 해 둠 (다음에 열 때 바로 보임)
        await saveCachedCatalog(fresh.raw);
        if (!cancelled) setState({ status: "ready", catalog: fresh.catalog });
        return;
      }
      if (cancelled) return;
      // 버전이 같거나 받기에 실패함: 저장본이 있으면(일부만 읽혔어도) 그대로 보여 주고, 없으면 오류
      setState(
        cached ? { status: "ready", catalog: cached.catalog } : { status: "error", catalog: null },
      );
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status: state.status, catalog: state.catalog, retry };
}
