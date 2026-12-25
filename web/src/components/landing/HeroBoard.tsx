"use client";
// 첫 화면의 판. 처음에는 한 달 전체를 보여 주고, 고른 조각을 다시 누르면 원래대로 돌아감
import { useState } from "react";
import type { PieceView } from "@/lib/view";
import Board from "./Board";

// 아래 className의 비율과 같은 값
const SIZES = {
  sm: { width: 350, height: 440 },
  md: { width: 688, height: 480 },
  lg: { width: 660, height: 720 },
};

export default function HeroBoard({
  pieces,
  label,
}: {
  pieces: readonly PieceView[];
  label: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Board
      settle
      pieces={pieces}
      sizes={SIZES}
      selectedId={selected}
      onSelect={(id) => setSelected((old) => (old === id ? null : id))}
      label={label}
      className="aspect-[350/440] w-full [--board-radius:22px] sm:aspect-[688/480] sm:[--board-radius:28px] lg:aspect-[660/720] lg:[--board-radius:32px]"
    />
  );
}
