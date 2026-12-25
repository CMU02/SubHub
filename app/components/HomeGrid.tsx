// 홈의 아이콘 판 (DESIGN.md "Icon Grid", 시그니처)
// 구독을 결제일 순으로 같은 크기의 칸에 놓음. 누른 칸의 줄 아래에 카드가 펼쳐지고, 카드를 누르면 상세로 감
// - 한 번에 하나만 펼침. 같은 칸을 다시 누르면 접음. 방금 추가한 구독은 펼쳐서 보여 줌
// - 칸 수와 높이 계산은 domain/homeGrid.ts
import { useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import type { HomeRow } from "../domain/home";
import { GRID, gridColumns, gridRows, initialOpenId, openPanelBottom } from "../domain/homeGrid";
import type { DisplayCurrency } from "../domain/money";
import GridCell from "./GridCell";
import GridPanel from "./GridPanel";

interface HomeGridProps {
  /** 결제일 순 */
  rows: HomeRow[];
  display: DisplayCurrency;
  /** 방금 추가한 구독 id. 그 구독을 펼침 */
  newSubscriptionId: string | null;
  onOpenSubscription: (subscriptionId: string) => void;
  /** 카드를 펼쳤을 때, 그 카드의 아래 끝 (판 위에서부터) */
  onReveal: (bottom: number) => void;
}

export default function HomeGrid({
  rows,
  display,
  newSubscriptionId,
  onOpenSubscription,
  onReveal,
}: HomeGridProps) {
  const columns = gridColumns(useWindowDimensions().width);
  const lines = gridRows(rows, columns);
  const ids = rows.map((r) => r.subscription.id);

  // undefined: 아직 누른 적 없음(처음 상태를 따름), null: 모두 접음
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [seenNewId, setSeenNewId] = useState<string | null>(null);
  // 저장 직후에는 id가 목록보다 먼저 올 수 있으므로, 그 구독이 목록에 생겼을 때 한 번만 펼침
  if (newSubscriptionId == null) {
    if (seenNewId != null) setSeenNewId(null);
  } else if (newSubscriptionId !== seenNewId && ids.includes(newSubscriptionId)) {
    setSeenNewId(newSubscriptionId);
    setChosen(newSubscriptionId);
  }
  // 펼친 구독을 지웠으면 처음 상태로
  const openId =
    chosen === undefined || (chosen !== null && !ids.includes(chosen))
      ? initialOpenId(ids, columns)
      : chosen;

  // 글자 크기 설정에 따라 칸 높이가 달라지므로 첫 줄을 재어 씀
  const [cellHeight, setCellHeight] = useState(0);
  // 하나뿐이면 칸과 카드가 같은 말을 두 번 하므로 카드만 둠
  const only = rows.length === 1 ? rows[0] : null;

  const toggle = (id: string, line: number) => {
    const next = id === openId ? null : id;
    setChosen(next);
    if (next && cellHeight > 0) onReveal(openPanelBottom({ row: line, cellHeight }));
  };

  // 방금 추가한 구독이 아래쪽 줄이면 그 카드가 보이는 데까지
  const newLine = lines.findIndex((l) => l.some((r) => r.subscription.id === newSubscriptionId));
  const newBottom =
    newLine < 0 || cellHeight === 0 ? 0 : openPanelBottom({ row: newLine, cellHeight });
  useEffect(() => {
    if (newBottom > 0) onReveal(newBottom);
  }, [newBottom, onReveal]);

  if (only) {
    return (
      <View className="mx-4" style={{ marginTop: -GRID.rowGap }}>
        <GridPanel
          row={only}
          origin={0.5}
          isNew={only.subscription.id === newSubscriptionId}
          display={display}
          onOpenSubscription={onOpenSubscription}
        />
      </View>
    );
  }

  return (
    <View className="mx-4">
      {lines.map((line, r) => {
        const at = line.findIndex((row) => row.subscription.id === openId);
        return (
          <View key={line[0].subscription.id} style={{ marginTop: r === 0 ? 0 : GRID.rowGap }}>
            <View
              className="flex-row"
              style={{ gap: GRID.gap }}
              onLayout={
                r === 0
                  ? (e) => setCellHeight(Math.round(e.nativeEvent.layout.height * 10) / 10)
                  : undefined
              }
            >
              {line.map((row, c) => (
                <GridCell
                  key={row.subscription.id}
                  row={row}
                  // 왼쪽 위부터 비스듬히 차례로 나타남
                  order={r + c}
                  open={row.subscription.id === openId}
                  onPress={() => toggle(row.subscription.id, r)}
                />
              ))}
              {/* 마지막 줄의 남은 칸: 다른 줄과 칸 폭을 맞춤 */}
              {Array.from({ length: columns - line.length }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 상태 없는 빈 자리라 순서가 바뀔 일이 없음
                <View key={`empty-${i}`} className="flex-1" />
              ))}
            </View>
            <GridPanel
              row={at < 0 ? null : line[at]}
              origin={(Math.max(at, 0) + 0.5) / columns}
              isNew={at >= 0 && line[at].subscription.id === newSubscriptionId}
              display={display}
              onOpenSubscription={onOpenSubscription}
            />
          </View>
        );
      })}
    </View>
  );
}
