"use client";
// "한 판": 한 달 구독료를 금액만큼 나눈 판. 배치와 색 계산은 앱 홈과 같은 @subhub/shared를 씀.
// 서버에서는 화면 폭마다 정한 기준 크기로 퍼센트 자리를 계산해 두고, 브라우저에서는 실제 크기로 다시 계산함
import { type BoardPiece, boardColor, layoutBoard } from "@subhub/shared";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ServiceGlyph } from "@/lib/icons";
import type { PieceView } from "@/lib/view";
import styles from "./Board.module.css";

export interface BoardSize {
  width: number;
  height: number;
}

/** 화면 폭마다의 기준 크기. CSS의 판 비율과 같아야 처음 그린 자리가 움직이지 않음 */
export type BoardSizes = { sm: BoardSize; md?: BoardSize; lg?: BoardSize };

const GAP_WIDE = 12;
const GAP_NARROW = 8;

/** 앱 홈의 치수 (app/domain/homeBoard.ts BOARD). 휴대폰 그림의 폭에 맞춰 줄여 씀 */
const APP_WIDTH = 361;
const appLayout = (pieces: readonly PieceView[], size: BoardSize, selectedId: string | null) => {
  const unit = size.width / APP_WIDTH;
  return layoutBoard(pieces, {
    ...size,
    gap: 6 * unit,
    selectedId,
    selectedShare: 0.38,
    minShare: 0.05,
    minWidth: 48 * unit,
    minHeight: 56 * unit,
    selectedMinWidth: 148 * unit,
    selectedMinHeight: 116 * unit,
  });
};

const wideLayout = (pieces: readonly PieceView[], size: BoardSize, selectedId: string | null) =>
  layoutBoard(pieces, {
    ...size,
    gap: size.width >= 600 ? GAP_WIDE : GAP_NARROW,
    selectedId,
    selectedShare: 0.4,
    minShare: 0.05,
    // 손가락으로 누를 수 있는 크기(44px)보다 작아지지 않게
    minWidth: size.width >= 600 ? 88 : 48,
    minHeight: size.height >= 400 ? 72 : 48,
  });

const percent = (value: number, total: number) => `${((value / total) * 100).toFixed(3)}%`;

const position = (piece: BoardPiece, size: BoardSize, suffix = "") => ({
  [`--x${suffix}`]: percent(piece.x, size.width),
  [`--y${suffix}`]: percent(piece.y, size.height),
  [`--w${suffix}`]: percent(piece.width, size.width),
  [`--h${suffix}`]: percent(piece.height, size.height),
});

/** 금액 문자열의 대략의 너비(em). Paperlogy 굵은 글자의 숫자 0.67, 쉼표·점 0.25, 기호 */
const amountWidth = (amount: string) =>
  [...amount].reduce((sum, c) => {
    if (c === "₩") return sum + 1.32;
    if (c === "¥") return sum + 0.8;
    if (c === "," || c === ".") return sum + 0.26;
    return sum + 0.68;
  }, 0);

export default function Board({
  pieces,
  sizes,
  selectedId,
  onSelect,
  label,
  className = "",
  settle = false,
  app = false,
}: {
  pieces: readonly PieceView[];
  sizes: BoardSizes;
  selectedId: string | null;
  onSelect: (id: string) => void;
  label: string;
  className?: string;
  settle?: boolean;
  /** 앱 홈과 같은 모양: 고른 조각에만 이름과 D-n, 나머지는 아이콘과 금액 */
  app?: boolean;
}) {
  const layout = app ? appLayout : wideLayout;
  const board = useRef<HTMLUListElement>(null);
  const [size, setSize] = useState<BoardSize | null>(null);
  // 창 크기가 바뀔 때는 바로 따라가고, 고를 때만 움직임
  const [moving, setMoving] = useState(false);
  const [lastSelected, setLastSelected] = useState(selectedId);
  if (lastSelected !== selectedId) {
    setLastSelected(selectedId);
    setMoving(true);
  }

  useEffect(() => {
    if (!board.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((old) => {
        if (old && old.width === width && old.height === height) return old;
        setMoving(false);
        return { width, height };
      });
    });
    observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  const measured = size && layout(pieces, size, selectedId);
  const nominal = Object.entries(sizes).map(([name, s]) => ({
    suffix: `-${name}`,
    size: s,
    pieces: layout(pieces, s, selectedId),
  }));

  return (
    <ul
      ref={board}
      aria-label={label}
      className={[
        styles.board,
        moving && styles.moving,
        settle && styles.settle,
        app && styles.app,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {pieces.map((piece, i) => {
        const color = boardColor(piece.color);
        const place =
          size && measured
            ? position(measured[i], size)
            : Object.assign({}, ...nominal.map((n) => position(n.pieces[i], n.size, n.suffix)));
        return (
          <li key={piece.id} className={styles.piece} style={place as CSSProperties}>
            <button
              type="button"
              aria-pressed={piece.id === selectedId}
              aria-label={`${piece.name}, ${piece.dateLong}, ${piece.amount}`}
              data-text={color.text}
              className={styles.button}
              style={{ "--piece": color.background, "--i": i } as CSSProperties}
              onClick={() => onSelect(piece.id)}
            >
              <span className={styles.body}>
                <ServiceGlyph icon={piece.icon} className={styles.icon} />
                {app ? <span className={styles.dday}>{piece.dday}</span> : null}
                <span className={styles.text}>
                  <span className={styles.name}>{piece.name}</span>
                  <span
                    className={styles.amount}
                    style={{ "--chars": amountWidth(piece.amount).toFixed(2) } as CSSProperties}
                  >
                    {piece.amount}
                  </span>
                  <span className={styles.date}>
                    {piece.id === selectedId ? piece.dateLong : piece.date}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
