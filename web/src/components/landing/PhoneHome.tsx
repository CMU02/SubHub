"use client";
// 휴대폰 안의 앱 홈. 조각을 누르면 그날까지 빠져나갈 금액과 막대가 바뀜.
// 화면에 들어오면 첫 결제에서 다음 조각으로 한 번 바꿔 보여 줌. 그 전에 직접 누르면 하지 않음
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useEntrance } from "@/lib/useEntrance";
import type { PieceView, UntilView } from "@/lib/view";
import Board from "./Board";
import styles from "./Phone.module.css";
import ServiceTile from "./ServiceTile";

const BOARD_SIZES = { sm: { width: 361, height: 272 } };
const DEMO_DELAY = 700;

function RollingFigure({ figure }: { figure: string }) {
  const digits = [..."0123456789"];
  return (
    <span aria-hidden className={styles.digits}>
      {[...figure].map((c, i) => {
        // 자릿수가 늘어도 같은 자리끼리 이어지게 오른쪽부터 셈
        const place = figure.length - i;
        return digits.includes(c) ? (
          <span key={place} className={styles.digit}>
            <span className={styles.strip} style={{ "--digit": c } as CSSProperties}>
              {digits.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ) : (
          <span key={place}>{c}</span>
        );
      })}
    </span>
  );
}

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
  yearly: string;
  all: string;
  sorted: string;
}

export default function PhoneHome({
  pieces,
  until,
  finalId,
  copy,
}: {
  pieces: readonly PieceView[];
  until: readonly UntilView[];
  finalId: string;
  copy: PhoneCopy;
}) {
  const [ref, entrance] = useEntrance<HTMLDivElement>();
  const [selected, setSelected] = useState(finalId);
  // 직접 누른 뒤에만 바뀐 금액을 읽어 줌
  const [touched, setTouched] = useState(false);
  const touchedRef = useRef(false);
  const firstId = pieces[0].id;

  useEffect(() => {
    if (touchedRef.current) return;
    if (entrance === "wait") setSelected(firstId);
    if (entrance !== "play") return;
    const timer = setTimeout(() => {
      if (!touchedRef.current) setSelected(finalId);
    }, DEMO_DELAY);
    return () => clearTimeout(timer);
  }, [entrance, firstId, finalId]);

  const onSelect = (id: string) => {
    touchedRef.current = true;
    setTouched(true);
    setSelected(id);
  };

  const current = until.find((u) => u.id === selected) ?? until[0];

  return (
    // biome-ignore lint/a11y/useSemanticElements: 입력 묶음이 아니라 예시 화면이라 fieldset이 맞지 않음
    <div
      ref={ref}
      role="group"
      aria-label={copy.label}
      className={`${styles.frame} aspect-[417/876]`}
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
          <p>{copy.yearly}</p>
        </div>
        <Board
          app
          pieces={pieces}
          sizes={BOARD_SIZES}
          selectedId={selected}
          onSelect={onSelect}
          label={copy.heading}
          className={styles.board}
        />
        <div className={styles.until}>
          <p className="sr-only" aria-live={touched ? "polite" : undefined}>
            {`${current.label} ${copy.symbol}${current.figure}, ${current.share}`}
          </p>
          <div aria-hidden>
            <p>{current.label}</p>
            <div className={styles.untilRow}>
              <p className={styles.untilFigure}>
                <span className={styles.symbol}>{copy.symbol}</span>
                <RollingFigure figure={current.figure} />
              </p>
              <p>{current.share}</p>
            </div>
            <div className={styles.track}>
              <div className={styles.fill} style={{ width: `${current.percent}%` }} />
            </div>
          </div>
        </div>
        <p className={styles.listTitle}>
          <strong>{copy.all}</strong>
          <span>{copy.sorted}</span>
        </p>
        <ul className={styles.list}>
          {pieces.map((p) => (
            <li key={p.id} className={styles.row}>
              <ServiceTile color={p.color} icon={p.icon} />
              <span>
                {p.name}
                <small>{p.date}</small>
              </span>
              <span>{p.amount}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
