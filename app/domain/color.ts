// 색 문자열 계산 (화면과 무관한 순수 함수)

/** 구독 노선 색 10가지 (DESIGN.md Subscription route colors). 순서는 ColorPicker 견본 순서 */
export const SUBSCRIPTION_COLOR_HEXES = [
  "#007AFF",
  "#FF3B30",
  "#34C759",
  "#FF9500",
  "#AF52DE",
  "#FF2D55",
  "#5856D6",
  "#00C7BE",
  "#FFD60A",
  "#8E8E93",
] as const;

const toByte = (n: number) => Math.min(255, Math.max(0, Math.round(n)));

/** hex(#RGB/#RGBA/#RRGGBB/#RRGGBBAA)나 rgb()/rgba()의 RGB. 해석할 수 없으면 null */
const parseRgb = (color: string): [number, number, number] | null => {
  const c = color.trim();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(c);
  if (hex) {
    const h = hex[1];
    const full = h.length <= 4 ? [...h].map((x) => x + x).join("") : h;
    const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
    return [r, g, b];
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(c);
  if (!m) return null;
  const rgb = [Number(m[1]), Number(m[2]), Number(m[3])];
  return rgb.some((n) => Number.isNaN(n)) ? null : [toByte(rgb[0]), toByte(rgb[1]), toByte(rgb[2])];
};

/**
 * color를 ground에 amount(0~1)만큼 섞은 불투명한 #RRGGBB.
 * color를 해석할 수 없으면 ground를, ground도 해석할 수 없으면 ground 문자열을 그대로 돌려줌
 */
export const mixColors = (color: string, ground: string, amount: number): string => {
  const base = parseRgb(ground);
  if (!base) return ground;
  const top = parseRgb(color) ?? base;
  const mixed = base.map((g, i) => toByte(g + (top[i] - g) * amount));
  return `#${mixed.map((n) => n.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
};

/** 달력의 결제일 칸에 섞는 구독 색의 양 */
const PAYDAY_TINT = 0.18;

/** 구독 색을 바탕색에 옅게 섞은 결제일 칸의 색. 위에 놓인 ink 숫자가 늘 4.5:1 이상 */
export const paydayTint = (color: string, ground: string): string =>
  mixColors(color, ground, PAYDAY_TINT);

/**
 * hex(#RGB/#RGBA/#RRGGBB/#RRGGBBAA)나 rgb()/rgba() 색에 새 알파를 적용한 rgba()를 돌려줌.
 * 원래 알파는 버림. 해석할 수 없는 값(oklch, transparent 등)은 같은 알파의 검정으로 대체해
 * 잘못된 색 문자열이 나오지 않게 함.
 */
export function withAlpha(color: string, alpha: number): string {
  const rgb = parseRgb(color);
  if (!rgb) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}
