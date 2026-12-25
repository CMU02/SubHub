"use client";
// 첫 화면의 아이콘 판. 가장 가까운 결제를 펼쳐 둔 채 시작하고, 펼친 구독을 다시 누르면 접힘
import { useState } from "react";
import type { TileView } from "@/lib/view";
import styles from "./Hero.module.css";
import IconGrid from "./IconGrid";

export default function HeroGrid({ tiles, label }: { tiles: readonly TileView[]; label: string }) {
  const [openId, setOpenId] = useState<string | null>(tiles[0].id);
  // 누른 뒤에는 처음 나타나는 움직임을 다시 하지 않음
  const [touched, setTouched] = useState(false);
  return (
    <div className={styles.box}>
      <IconGrid
        intro={!touched}
        tiles={tiles}
        columns={3}
        openId={openId}
        onOpen={(id) => {
          setTouched(true);
          setOpenId(id);
        }}
        label={label}
        className={styles.grid}
      />
    </div>
  );
}
