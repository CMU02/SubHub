// 인기 서비스 목록(프리셋): D1 행을 GET /api/presets 응답 모양으로 바꿈
import type { PresetCatalog, PresetCurrency, PresetNames, PresetService } from "@subhub/shared";

/** services 테이블 행 (active = 1인 것만 조회하므로 active 칸은 쓰지 않음) */
export type ServiceRow = {
  id: string;
  name_ko: string;
  name_en: string | null;
  name_ja: string | null;
  aliases: string;
  category: string;
  color: string;
  icon: string;
  sort_order: number;
};

/** plans 테이블 행 */
export type PlanRow = {
  id: string;
  service_id: string;
  name_ko: string;
  name_en: string | null;
  name_ja: string | null;
  price_krw: number | null;
  price_usd: number | null;
  price_jpy: number | null;
  is_default: number;
  sort_order: number;
};

// meta에 version이 없을 때 쓰는 값 (0001 마이그레이션의 첫 값과 같음)
const DEFAULT_VERSION = "0";

// sort_order가 같으면 id로 한 번 더 비교함. SQL에 ORDER BY가 없어 D1 행 순서에 기대면 순서가 바뀔 수 있음
const bySortOrder = (
  a: { id: string; sort_order: number },
  b: { id: string; sort_order: number },
) => a.sort_order - b.sort_order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// NULL인 언어는 키를 넣지 않음
function toNames(row: { name_ko: string; name_en: string | null; name_ja: string | null }) {
  const names: PresetNames = { ko: row.name_ko };
  if (row.name_en !== null) names.en = row.name_en;
  if (row.name_ja !== null) names.ja = row.name_ja;
  return names;
}

// NULL인 통화는 키를 넣지 않음
function toPrices(row: PlanRow) {
  const prices: Partial<Record<PresetCurrency, number>> = {};
  if (row.price_krw !== null) prices.KRW = row.price_krw;
  if (row.price_usd !== null) prices.USD = row.price_usd;
  if (row.price_jpy !== null) prices.JPY = row.price_jpy;
  return prices;
}

// 쉼표로 나누고 앞뒤 공백과 빈 값을 뺌
function toAliases(aliases: string) {
  return aliases
    .split(",")
    .map((a) => a.trim())
    .filter((a) => a.length > 0);
}

/** 서비스·요금제 행을 카탈로그로 묶음. 각각 sort_order(같으면 id) 순서이고 요금제가 없는 서비스는 뺌 */
export function toCatalog(
  version: string,
  services: ServiceRow[],
  plans: PlanRow[],
): PresetCatalog {
  const plansByService = new Map<string, PlanRow[]>();
  for (const p of plans) {
    const list = plansByService.get(p.service_id);
    if (list) list.push(p);
    else plansByService.set(p.service_id, [p]);
  }

  const result: PresetService[] = [];
  for (const s of [...services].sort(bySortOrder)) {
    const rows = plansByService.get(s.id);
    if (!rows || rows.length === 0) continue;
    result.push({
      id: s.id,
      names: toNames(s),
      aliases: toAliases(s.aliases),
      category: s.category,
      color: s.color,
      icon: s.icon,
      plans: [...rows].sort(bySortOrder).map((p) => ({
        id: p.id,
        names: toNames(p),
        prices: toPrices(p),
        isDefault: p.is_default === 1,
      })),
    });
  }
  return { version, services: result };
}

/** D1에서 활성 서비스, 요금제, 데이터 버전을 읽어 카탈로그로 만듦 */
export async function loadCatalog(db: D1Database): Promise<PresetCatalog> {
  // batch는 한 트랜잭션으로 실행되므로 세 쿼리가 같은 시점의 데이터를 읽음.
  // 따로 실행하면 그 사이에 마이그레이션이 커밋되어 새 version에 옛 행이 붙을 수 있음
  const [services, plans, meta] = await db.batch([
    db.prepare("SELECT * FROM services WHERE active = 1"),
    db.prepare("SELECT * FROM plans"),
    db.prepare("SELECT value FROM meta WHERE key = 'version'"),
  ]);
  const version = (meta.results[0] as { value: string } | undefined)?.value ?? DEFAULT_VERSION;
  return toCatalog(version, services.results as ServiceRow[], plans.results as PlanRow[]);
}
