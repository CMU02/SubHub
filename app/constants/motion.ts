// 움직임 값 (DESIGN.md "Motion"). 이징 하나에 길이만 다르게 씀
import { Easing } from "react-native-reanimated";

export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

export const MOTION = {
  /** 블록 펼치기, 숫자 굴림 */
  block: 420,
  /** 추가 메뉴 열기 / 닫기 */
  menuOpen: 380,
  menuClose: 260,
  /** 탭 선택 표시 이동 */
  tab: 260,
  /** 누르는 동안 살짝 작아짐 */
  press: 120,
  /** 상세가 밀려 들어오는 동안 막대가 기다리는 시간 */
  enter: 240,
  /** 분석 막대가 왼쪽부터 차례로 자라는 간격 */
  stagger: 40,
} as const;
