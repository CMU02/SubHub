// 구독 색을 타일과 카드 바탕으로 쓸 때의 색과 글자색. 앱 홈과 웹 소개 페이지가 함께 씀

export interface BoardColor {
  background: string;
  /** 위에 놓을 글자. dark는 짙은 글자, light는 흰 글자 */
  text: "dark" | "light";
}

const MIN_CONTRAST = 4.5;
/** 짙은 글자 색 (DESIGN.md on-light-tile) */
const DARK_TEXT = "#062B25";

const channels = (hex: string): [number, number, number] | null => {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  return match
    ? [Number.parseInt(match[1], 16), Number.parseInt(match[2], 16), Number.parseInt(match[3], 16)]
    : null;
};

const luminance = (rgb: readonly number[]): number => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number, b: number): number =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const toHex = (rgb: readonly number[]): string =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/**
 * 구독 색을 바탕으로 씀. 밝은 색은 그대로 두고 짙은 글자를,
 * 나머지는 흰 글자가 4.5:1이 될 때까지만 어둡게 함
 */
export const boardColor = (color: string): BoardColor => {
  const rgb = channels(color) ?? [142, 142, 147];
  const dark = luminance(channels(DARK_TEXT) ?? [0, 0, 0]);
  // 흰 글자가 큰 글자 기준(3:1)에도 못 미치는 밝은 색만 짙은 글자로
  if (contrast(1, luminance(rgb)) < 3 && contrast(luminance(rgb), dark) >= MIN_CONTRAST) {
    return { background: toHex(rgb), text: "dark" };
  }
  let shade = rgb as readonly number[];
  while (contrast(1, luminance(shade.map(Math.round))) < MIN_CONTRAST) {
    shade = shade.map((c) => c * 0.98);
  }
  return { background: toHex(shade), text: "light" };
};
