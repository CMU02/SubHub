// 상세 머리 카드의 작은 노선 (DESIGN.md Route Map → "Detail mini route")
// 오늘 점 → 다음 결제 정류장까지 민트 선, 그 뒤 30일 끝 눈금까지 가는 회색 선, 아래 눈금 줄 "오늘 / 12월 5일 / 30일".
// - 오늘 결제(D-0): 오늘 점이 구독 색 링을 두르고, 선은 모두 회색
// - 30일 밖(연간 등): 끝까지 민트 선 + 민트 끝 눈금, 정류장 없이 오른쪽에 "D-99 · 2027년 3월 2일"
// 정류장 위치는 실제 남은 일수로만 정하고, 겹치는 라벨은 숨기거나 카드 안으로 맞춤 (domain/miniRoute.ts)
import { useState } from "react";
import { type LayoutChangeEvent, Text, View } from "react-native";
import { layoutScaleLabels, miniRoute, miniRouteX } from "../domain/miniRoute";
import type { TemplatePart } from "../utils/templateParts";
import { discSize, StopDisc } from "./RouteStop";

const TRACK = 24; // 정류장(오늘 결제 24)이 들어가는 줄 높이
const MID = TRACK / 2;
const DOT = 14; // 오늘 점
const INSET = DOT / 2; // 트랙 양 끝 (점이 카드 여백 밖으로 나가지 않게)
const LINE = 4;
const REST = 2; // 정류장 뒤 회색 선
const TICK = { w: 1.5, h: 12 };

// 눈금 줄은 픽셀 위치로 맞추므로 글자 크기 확대를 따르지 않음
const FIXED = { allowFontScaling: false } as const;

interface MiniRouteProps {
  /** 다음 결제까지 남은 일수 */
  days: number;
  color: string;
  changed?: boolean;
  todayLabel: string;
  /** 정류장 아래 날짜 ("12월 5일") */
  dateLabel: string;
  /** 오른쪽 끝 "30일" */
  endLabel: string;
  /** 30일 밖일 때 오른쪽 라벨 조각 ("D-99 · 2027년 3월 2일"). dday 조각만 countdown-ink */
  beyond?: TemplatePart[];
  accessibilityLabel: string;
}

type Widths = { today: number; stop: number; end: number };

export default function MiniRoute({
  days,
  color,
  changed,
  todayLabel,
  dateLabel,
  endLabel,
  beyond,
  accessibilityLabel,
}: MiniRouteProps) {
  const [width, setWidth] = useState(0);
  const [widths, setWidths] = useState<Widths>({ today: 0, stop: 0, end: 0 });
  const route = miniRoute(days);
  const isToday = route.days === 0;
  const x = miniRouteX(route.fraction, width, INSET);
  const start = INSET;
  const end = width - INSET;

  const measure = (key: keyof Widths) => (e: LayoutChangeEvent) => {
    const w = Math.ceil(e.nativeEvent.layout.width);
    setWidths((prev) => (prev[key] === w ? prev : { ...prev, [key]: w }));
  };

  const labels = layoutScaleLabels({
    width,
    stopX: x,
    todayWidth: widths.today,
    stopWidth: widths.stop,
    endWidth: widths.end,
  });
  // 날짜 라벨 폭을 재기 전에는 눈금 줄을 숨김 (한 프레임 동안 라벨이 튀지 않게)
  const ready = width > 0 && (isToday || beyond != null || widths.stop > 0);
  const stopSize = discSize({ kind: isToday ? "origin" : "stop", changed });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={{ height: TRACK }}>
        {width > 0 ? (
          <>
            {/* 정류장 뒤 남은 구간 (회색) */}
            <View
              className="absolute bg-separator rounded-full"
              style={{ left: start, width: end - start, top: MID - REST / 2, height: REST }}
            />
            {/* 오늘 → 정류장 (30일 밖이면 끝까지) 민트 선 */}
            {!isToday ? (
              <View
                className="absolute bg-route rounded-full"
                style={{ left: start, width: x - start, top: MID - LINE / 2, height: LINE }}
              />
            ) : null}
            {/* 30일 끝 눈금 (30일 밖이면 민트) */}
            <View
              className={`absolute rounded-full ${route.inWindow ? "bg-ink-3" : "bg-route"}`}
              style={{
                left: end - TICK.w / 2,
                width: route.inWindow ? TICK.w : 3,
                top: MID - TICK.h / 2,
                height: TICK.h,
              }}
            />
            {isToday ? (
              // 오늘 결제: 오늘 점이 구독 색 링을 두름
              <View
                className="absolute"
                style={{ left: start - stopSize / 2, top: MID - stopSize / 2 }}
              >
                <StopDisc colors={[color]} kind="origin" changed={changed} />
              </View>
            ) : (
              <>
                <View
                  className="absolute rounded-full bg-today-dot"
                  style={{ left: start - DOT / 2, top: MID - DOT / 2, width: DOT, height: DOT }}
                />
                {route.inWindow ? (
                  <View
                    className="absolute"
                    style={{ left: x - stopSize / 2, top: MID - stopSize / 2 }}
                  >
                    <StopDisc colors={[color]} changed={changed} />
                  </View>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </View>

      {/* 눈금 줄 */}
      <View className="h-4 mt-1.5" style={{ opacity: ready ? 1 : 0 }}>
        <Text
          {...FIXED}
          onLayout={measure("today")}
          className="absolute left-0 type-caption text-ink-2"
          style={{ opacity: isToday || labels.showToday || beyond ? 1 : 0 }}
        >
          {todayLabel}
        </Text>
        {beyond ? (
          <Text {...FIXED} className="absolute right-0 type-caption text-ink-2">
            {beyond.map((part, i) =>
              part.param === "dday" ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: 번역 문구를 나눈 조각이라 순서가 고정
                <Text key={i} className="type-caption-strong text-countdown-ink">
                  {part.text}
                </Text>
              ) : (
                part.text
              ),
            )}
          </Text>
        ) : (
          <>
            {!isToday ? (
              <Text
                {...FIXED}
                onLayout={measure("stop")}
                className="absolute type-caption text-ink-2"
                style={{ left: labels.stopLeft }}
              >
                {dateLabel}
              </Text>
            ) : null}
            <Text
              {...FIXED}
              onLayout={measure("end")}
              className="absolute right-0 type-caption text-ink-2"
              style={{ opacity: isToday || labels.showEnd ? 1 : 0 }}
            >
              {endLabel}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
