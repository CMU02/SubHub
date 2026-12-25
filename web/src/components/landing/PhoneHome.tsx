"use client";
// 휴대폰 안의 앱 홈. 구독을 누르면 그 줄 아래에 카드가 펼쳐짐.
// 화면에 들어오면 타일이 차례로 나타난 뒤 하나를 펼쳐 보여 줌. 그 전에 직접 누르면 하지 않음
import { CalendarClock, ChartColumn, House, type LucideIcon, Plus, Settings } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useEntrance } from "@/lib/useEntrance";
import type { TileView } from "@/lib/view";
import IconGrid from "./IconGrid";
import styles from "./Phone.module.css";

const DEMO_DELAY = 900;
const TAB_ICONS: LucideIcon[] = [House, CalendarClock, ChartColumn, Settings];

function StatusIcons() {
  return (
    <svg aria-hidden="true" viewBox="0 0 76 13" fill="currentColor" className={styles.statusIcons}>
      <rect x="0" y="8" width="3" height="5" rx="1" />
      <rect x="5" y="5.5" width="3" height="7.5" rx="1" />
      <rect x="10" y="3" width="3" height="10" rx="1" />
      <rect x="15" y="0.5" width="3" height="12.5" rx="1" />
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M25 4.8a11 11 0 0 1 14 0M27.8 8.2a6.6 6.6 0 0 1 8.4 0" />
      </g>
      <circle cx="32" cy="11.4" r="1.6" />
      <rect
        x="46.5"
        y="0.5"
        width="25"
        height="12"
        rx="3.6"
        fill="none"
        stroke="currentColor"
        opacity="0.5"
      />
      <rect x="48.5" y="2.5" width="21" height="8" rx="2" />
      <path d="M73.5 4.5v4c.9-.3 1.5-1.1 1.5-2s-.6-1.7-1.5-2" opacity="0.5" />
    </svg>
  );
}

export interface PhoneCopy {
  label: string;
  heading: string;
  symbol: string;
  total: string;
  summary: ReactNode;
  /** 하단 탭 네 개의 이름 */
  tabs: readonly string[];
}

export default function PhoneHome({
  tiles,
  finalId,
  copy,
}: {
  tiles: readonly TileView[];
  /** 마지막에 펼쳐져 있는 구독 */
  finalId: string;
  copy: PhoneCopy;
}) {
  const [ref, entrance] = useEntrance<HTMLDivElement>();
  const [openId, setOpenId] = useState<string | null>(finalId);
  const touched = useRef(false);

  useEffect(() => {
    if (touched.current) return;
    if (entrance === "wait") setOpenId(null);
    if (entrance !== "play") return;
    const timer = setTimeout(() => {
      if (!touched.current) setOpenId(finalId);
    }, DEMO_DELAY);
    return () => clearTimeout(timer);
  }, [entrance, finalId]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: 입력 묶음이 아니라 예시 화면이라 fieldset이 맞지 않음
    <div
      ref={ref}
      role="group"
      aria-label={copy.label}
      data-entrance={entrance}
      className={styles.frame}
    >
      <div className={styles.screen}>
        <div aria-hidden className={styles.status}>
          <span>9:41</span>
          <StatusIcons />
        </div>
        <div className={styles.summary}>
          <p className={styles.heading}>{copy.heading}</p>
          <p className={styles.total}>
            <span className={styles.symbol}>{copy.symbol}</span>
            {copy.total}
          </p>
          <p>{copy.summary}</p>
        </div>
        <IconGrid
          chevron
          tiles={tiles}
          columns={4}
          openId={openId}
          onOpen={(id) => {
            touched.current = true;
            setOpenId(id);
          }}
          label={copy.heading}
          className={styles.grid}
        />
        {/* 하단 탭과 추가 버튼은 그림. 웹에서는 누를 일이 없어 버튼으로 만들지 않음 */}
        <div aria-hidden className={styles.tabBar}>
          <div className={styles.tabs}>
            {copy.tabs.map((tab, i) => {
              const Icon = TAB_ICONS[i];
              return (
                <span key={tab} className={styles.tab}>
                  <Icon strokeWidth={1.75} />
                  {tab}
                </span>
              );
            })}
          </div>
          <span className={styles.add}>
            <Plus />
          </span>
        </div>
      </div>
    </div>
  );
}
