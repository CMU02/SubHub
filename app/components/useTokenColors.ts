// className을 받을 수 없는 곳(SVG, lucide 아이콘 color)에 쓸 v2 토큰 색. 테마가 바뀌면 다시 읽음
import { useCSSVariable } from "uniwind";
import { withAlpha } from "../domain/color";

const NAMES = [
  "--color-ink",
  "--color-ink-2",
  "--color-ink-3",
  "--color-changed-ink",
  "--color-brand-ink",
  "--color-on-brand",
  "--color-on-sub",
  "--color-on-light-tile",
  "--color-sub-gray",
  "--color-on-brand-container",
  // HeroUI 의미 변수 (v2 danger 토큰과 같은 값)
  "--danger",
  "--color-block-ground",
  "--color-block-ground-open",
  "--color-brand",
] as const;

// Material 3 pressed 상태 레이어: on-surface(ink)를 12% 불투명도로 얹음
const RIPPLE_ALPHA = 0.12;

export interface TokenColors {
  ink: string;
  ink2: string;
  ink3: string;
  changedInk: string;
  brandInk: string;
  onBrand: string;
  onSub: string;
  onLightTile: string;
  subGray: string;
  onBrandContainer: string;
  danger: string;
  /** 결제 블록에 구독 색을 섞을 바탕 (접힘 / 펼침) */
  blockGround: string;
  blockGroundOpen: string;
  brand: string;
  /** android_ripple.color용 눌림 상태 레이어 (ink 12%) */
  ripple: string;
}

export function useTokenColors(): TokenColors {
  const v = useCSSVariable([...NAMES]).map((c) => (c == null ? "transparent" : String(c)));
  return {
    ink: v[0],
    ink2: v[1],
    ink3: v[2],
    changedInk: v[3],
    brandInk: v[4],
    onBrand: v[5],
    onSub: v[6],
    onLightTile: v[7],
    subGray: v[8],
    onBrandContainer: v[9],
    danger: v[10],
    blockGround: v[11],
    blockGroundOpen: v[12],
    brand: v[13],
    ripple: withAlpha(v[0], RIPPLE_ALPHA),
  };
}
