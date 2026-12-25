"use client";
// 앱 홈의 "아이콘 판": 구독마다 같은 크기의 타일, 이름, 요금. 누른 칸의 줄 바로 아래에 카드가 펼쳐짐.
// 자리와 움직임은 모두 CSS로 정함. 치수는 쓰는 쪽(Hero.module.css, Phone.module.css)에서 변수로 줌
import { boardColor } from "@subhub/shared";
import { ChevronRight } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { ServiceGlyph } from "@/lib/icons";
import type { TileView } from "@/lib/view";
import styles from "./IconGrid.module.css";

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export default function IconGrid({
  tiles,
  columns,
  openId,
  onOpen,
  label,
  className = "",
  intro = false,
  chevron = false,
}: {
  tiles: readonly TileView[];
  /** 한 줄의 칸 수. CSS의 --columns와 같아야 함 */
  columns: number;
  openId: string | null;
  onOpen: (id: string | null) => void;
  label: string;
  className?: string;
  /** 처음에 타일이 차례로 나타난 뒤 카드가 펼쳐짐 */
  intro?: boolean;
  /** 앱처럼 카드의 이름 옆에 상세로 가는 화살표를 그림 */
  chevron?: boolean;
}) {
  const lineOf = (id: string | null) => {
    const index = tiles.findIndex((tile) => tile.id === id);
    return index < 0 ? null : Math.floor(index / columns);
  };
  const openLine = lineOf(openId);
  // 같은 줄에서 바꿀 때는 카드 자리는 그대로 두고 색과 글자만 바뀜
  const [last, setLast] = useState({ openId, openLine, swap: false });
  if (last.openId !== openId) {
    setLast({ openId, openLine, swap: openLine !== null && openLine === last.openLine });
  }

  return (
    <ul
      aria-label={label}
      data-swap={last.swap || undefined}
      className={`${styles.grid} ${intro ? styles.intro : ""} ${className}`}
    >
      {tiles.map((tile, i) => {
        const color = boardColor(tile.color);
        const line = Math.floor(i / columns);
        const open = tile.id === openId;
        return (
          <li
            key={tile.id}
            data-text={color.text}
            style={vars({
              "--color": color.background,
              "--i": i,
              "--line": line,
              "--col": i % columns,
            })}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-label={`${tile.name}, ${tile.dateLong}, ${tile.amount}`}
              data-below={(openLine !== null && line > openLine) || undefined}
              className={styles.cell}
              onClick={() => onOpen(open ? null : tile.id)}
            >
              <span className={styles.face}>
                <span className={styles.tile}>
                  <ServiceGlyph icon={tile.icon} className={styles.glyph} />
                  {tile.soon ? <span className={styles.badge}>{tile.dday}</span> : null}
                </span>
                <span className={styles.name}>{tile.name}</span>
                <span className={styles.amount}>{tile.amount}</span>
              </span>
            </button>
            <div data-open={open || undefined} className={styles.card}>
              <p className={styles.cardTop}>
                <ServiceGlyph icon={tile.icon} className={styles.cardGlyph} />
                {tile.dday}
              </p>
              <div className={styles.cardBottom}>
                <p className={styles.cardName}>
                  <strong>
                    {tile.name}
                    {chevron ? <ChevronRight aria-hidden className={styles.chevron} /> : null}
                  </strong>
                  {tile.schedule}
                </p>
                <p className={styles.cardAmount}>{tile.amount}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
