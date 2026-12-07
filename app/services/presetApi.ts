// 인기 서비스 목록(프리셋) 받아오기. RN 모듈을 쓰지 않아 bun test로 확인함 (services/__tests__/presetApi.test.ts)
// - 요청은 매개변수·본문·식별 헤더 없는 GET 하나뿐. 검색어와 고른 서비스는 서버로 보내지 않음
// - 실패(2xx가 아님, 시간 초과, 네트워크 오류, 모양이 틀림, 남은 서비스가 없음)는 모두 null로 돌려줌. 예외를 올리지 않음
// - 검사한 목록과 함께 받은 원본도 돌려줌. 저장본은 원본으로 둬서 이 빌드가 모르는 행을 새 빌드가 읽게 함
import type { PresetCatalog } from "@subhub/shared";
import { parseFetchedCatalog } from "../domain/presets";

/** 목록 서버 주소 (배포 주소는 Task 10에서 확인) */
export const PRESET_API_BASE_URL = "https://subhub-server.hyeonjun1968.workers.dev";

/** 기본 시간 제한 (ms) */
const DEFAULT_TIMEOUT_MS = 10000;

/**
 * 이 모듈이 쓰는 fetch 모양. 전역 fetch를 그대로 넘길 수 있음
 * (typeof fetch는 bun 타입에서 preconnect 같은 속성까지 요구해 테스트용 함수를 넘길 수 없음)
 */
export type PresetFetch = (url: string, init?: RequestInit) => Promise<Response>;

/** 받기 결과 */
export interface FetchedPresetCatalog {
  /** parseFetchedCatalog로 검사한 목록 (보여 줄 것) */
  catalog: PresetCatalog;
  /** 받은 응답 원본 (저장본으로 씀) */
  raw: unknown;
}

export interface FetchPresetCatalogOptions {
  /** 테스트에서 바꿔 끼울 fetch. 기본은 전역 fetch */
  fetchImpl?: PresetFetch;
  timeoutMs?: number;
}

/**
 * 서버에서 목록을 받아 parseFetchedCatalog로 검사함. 실패하거나 남은 서비스가 없으면 null.
 * 원본은 검사를 통과했을 때만 돌려줌 (모양이 틀린 응답이 저장본을 덮어쓰지 않게)
 * 시간 제한이 지나면 AbortController로 요청을 끊고, fetch가 끊기를 무시해도 null로 끝냄 (로딩이 끝나지 않는 일이 없게)
 */
export const fetchPresetCatalog = async ({
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: FetchPresetCatalogOptions = {}): Promise<FetchedPresetCatalog | null> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(null);
    }, timeoutMs);
  });

  const request = async (): Promise<FetchedPresetCatalog | null> => {
    try {
      // 옵션은 끊기 신호만. 헤더·본문을 붙이지 않음
      const response = await fetchImpl(`${PRESET_API_BASE_URL}/api/presets`, {
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const data: unknown = await response.json();
      const catalog = parseFetchedCatalog(data);
      return catalog ? { catalog, raw: data } : null;
    } catch {
      return null;
    }
  };

  try {
    // 본문을 읽는 동안에도 시간 제한이 걸리도록 파싱까지 묶어서 경주시킴
    return await Promise.race([request(), timedOut]);
  } finally {
    clearTimeout(timer);
  }
};
