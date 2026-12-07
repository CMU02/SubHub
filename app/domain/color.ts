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

/**
 * hex(#RGB/#RGBA/#RRGGBB/#RRGGBBAA)나 rgb()/rgba() 색에 새 알파를 적용한 rgba()를 돌려줌.
 * 원래 알파는 버림. 해석할 수 없는 값(oklch, transparent 등)은 같은 알파의 검정으로 대체해
 * 잘못된 색 문자열이 나오지 않게 함.
 */
export function withAlpha(color: string, alpha: number): string {
  const c = color.trim();
  let rgb: [number, number, number] | null = null;
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(c);
  if (hex) {
    const h = hex[1];
    const full = h.length <= 4 ? [...h].map((x) => x + x).join("") : h;
    const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
    rgb = [r, g, b];
  } else {
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(c);
    if (m) rgb = [toByte(Number(m[1])), toByte(Number(m[2])), toByte(Number(m[3]))];
  }
  if (!rgb || rgb.some((n) => Number.isNaN(n))) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}
