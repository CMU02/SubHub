// 인기 서비스 목록 (구독 추가 흐름 스택의 PresetList): 내비게이션 바 → 검색 칸 → 분류별 묶음 → "목록에 없으면 직접 입력"
// - iOS: 시트 안. bg 바탕 위 ListGroup 카드에 SubscriptionRow 모양의 행(36 타일 · 이름/요금제 수 · 오른쪽 "…부터")
// - Android: 전체 화면. surface 바탕에 AddMethodSheet의 Android 행처럼 카드 없는 72 행(ripple)
// - loading: 행 모양의 자리 표시 5개(움직임 없음) / error: 안내 + [다시 시도] + 직접 입력 행
// - 검색 결과가 없으면 "찾는 서비스가 없어요" + 직접 입력 행. refreshing은 ready와 같이 그림
// - 서비스를 누르면 확인 시트(components/PresetConfirmSheet)가 열림
// 구독 색은 앞쪽 타일에만 씀 (DESIGN.md)

import { ChevronRight, CircleX, Pencil, Search } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Button from "../../components/Button";
import IconTile from "../../components/IconTile";
import ListGroup from "../../components/ListGroup";
import NavBar from "../../components/NavBar";
import PresetConfirmSheet, {
  type PresetConfirmSheetProps,
} from "../../components/PresetConfirmSheet";
import SectionHeader from "../../components/SectionHeader";
import TopAppBar from "../../components/TopAppBar";
import { useTokenColors } from "../../components/useTokenColors";
import type { PresetCatalogStatus } from "../../hooks/usePresetCatalog";
import { useTranslation } from "../../hooks/useTranslation";
import {
  useBottomContentPadding,
  useInSheet,
  useScreenTopInset,
} from "../../navigations/tabBarInset";

const IS_ANDROID = Platform.OS === "android";

/** 목록 한 행 */
export interface PresetRowModel {
  id: string;
  name: string;
  /** 구독 색 10가지 중 하나 (모르는 색은 FALLBACK_COLOR로 바꾼 값) */
  color: string;
  /** 앱이 아는 아이콘 id (모르면 FALLBACK_ICON으로 바꾼 값) */
  icon: string;
  /** "요금제 3개 · 매월" */
  planCountLabel: string;
  /** "₩5,500부터". 가격이 없으면 null */
  fromPriceLabel: string | null;
}

/** 분류 하나의 묶음 */
export interface PresetGroupModel {
  category: string;
  /** 분류 머리글 (기존 카테고리 이름) */
  label: string;
  rows: PresetRowModel[];
}

export interface PresetListScreenProps {
  status: PresetCatalogStatus;
  groups: PresetGroupModel[];
  query: string;
  onChangeQuery: (q: string) => void;
  onPressService: (id: string) => void;
  onPressManual: () => void;
  onRetry: () => void;
  onClose: () => void;
  /** 서비스를 눌렀을 때 여는 확인 시트 (요금제·매월 결제일) */
  confirmSheet: PresetConfirmSheetProps;
}

// 자리 표시 행 개수
const PLACEHOLDER_ROWS = 5;

function SearchField({
  value,
  onChangeText,
  placeholder,
  clearLabel,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  clearLabel: string;
}) {
  const { ink2, ink3 } = useTokenColors();
  return (
    <View
      className={
        IS_ANDROID
          ? "mx-4 mt-1 mb-2 h-14 flex-row items-center gap-3 pl-4 pr-2 rounded-full bg-surface-2"
          : "mx-4 mt-1 mb-2 h-11 flex-row items-center gap-2 pl-3 pr-2 rounded-panel bg-surface"
      }
    >
      <Search size={IS_ANDROID ? 22 : 18} color={IS_ANDROID ? ink2 : ink3} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        maxFontSizeMultiplier={1.5}
        className={`flex-1 h-full ${IS_ANDROID ? "type-body" : "type-body-17"} text-ink py-0`}
        placeholderTextColorClassName={IS_ANDROID ? "accent-ink-2" : "accent-ink-3"}
        selectionColorClassName="accent-brand-ink"
        cursorColorClassName="accent-brand-ink"
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText("")}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={10}
          className="size-8 items-center justify-center active:opacity-60"
        >
          <CircleX size={20} strokeWidth={2} color={ink3} />
        </Pressable>
      ) : null}
    </View>
  );
}

function PresetRow({ row, onPress }: { row: PresetRowModel; onPress: () => void }) {
  const { ripple } = useTokenColors();
  const a11y = [row.name, row.planCountLabel, row.fromPriceLabel].filter(Boolean).join(", ");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      android_ripple={{ color: ripple }}
      className={
        IS_ANDROID
          ? "min-h-[72px] flex-row items-center gap-4 px-6 py-2"
          : "min-h-16 flex-row items-center gap-3 px-4 py-2 bg-surface active:bg-surface-2"
      }
    >
      <IconTile color={row.color} icon={row.icon} />
      <View className="flex-1 min-w-0">
        <Text className="type-body-strong text-ink" numberOfLines={1}>
          {row.name}
        </Text>
        <Text className="type-footnote text-ink-2" numberOfLines={1}>
          {row.planCountLabel}
        </Text>
      </View>
      {row.fromPriceLabel ? (
        <Text className="type-body-strong text-ink text-right">{row.fromPriceLabel}</Text>
      ) : null}
    </Pressable>
  );
}

/** 불러오는 동안의 행 모양 자리 표시 (움직임 없음) */
function PlaceholderRow() {
  return (
    <View
      className={
        IS_ANDROID
          ? "min-h-[72px] flex-row items-center gap-4 px-6 py-2"
          : "min-h-16 flex-row items-center gap-3 px-4 py-2 bg-surface"
      }
    >
      <View className="size-9 rounded-tile bg-surface-2" />
      <View className="flex-1 min-w-0 gap-2">
        <View className="h-3.5 w-2/5 rounded-full bg-surface-2" />
        <View className="h-3 w-1/4 rounded-full bg-surface-2" />
      </View>
      <View className="h-3.5 w-16 rounded-full bg-surface-2" />
    </View>
  );
}

/** "목록에 없으면 직접 입력" 행. 빈 추가 폼으로 감 */
function ManualRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { ink2, ink3, ripple } = useTokenColors();
  const row = (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: ripple }}
      className={
        IS_ANDROID
          ? "min-h-14 flex-row items-center gap-4 px-6 py-2"
          : "min-h-16 flex-row items-center gap-3 pl-4 pr-3 py-2 bg-surface active:bg-surface-2"
      }
    >
      <View
        className={`items-center justify-center bg-surface-2 ${IS_ANDROID ? "size-10 rounded-full" : "size-9 rounded-tile"}`}
      >
        <Pencil size={IS_ANDROID ? 20 : 18} color={ink2} />
      </View>
      <Text className="type-body text-ink flex-1" numberOfLines={2}>
        {label}
      </Text>
      {IS_ANDROID ? null : (
        <View className="w-5 items-end">
          <ChevronRight size={18} strokeWidth={2.25} color={ink3} />
        </View>
      )}
    </Pressable>
  );
  return IS_ANDROID ? row : <ListGroup>{row}</ListGroup>;
}

/** 분류 묶음: iOS는 머리글 + 카드, Android는 머리글 + 카드 없는 행 */
function Group({ title, first, children }: { title: string; first: boolean; children: ReactNode }) {
  if (IS_ANDROID) {
    return (
      <View className={first ? "mt-2" : "mt-4"}>
        <Text className="type-callout-strong text-ink-2 px-6 pt-2 pb-1" accessibilityRole="header">
          {title}
        </Text>
        {children}
      </View>
    );
  }
  return (
    <View className={first ? "mt-3" : "mt-6"}>
      <SectionHeader title={title} />
      <ListGroup>{children}</ListGroup>
    </View>
  );
}

/** 목록 아래 안내 문구 ("찾는 서비스가 없어요", "목록을 불러오지 못했어요") */
function Message({ text }: { text: string }) {
  return (
    <Text className="type-body text-ink-2 text-center px-8" accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

export default function PresetListScreen({
  status,
  groups,
  query,
  onChangeQuery,
  onPressService,
  onPressManual,
  onRetry,
  onClose,
  confirmSheet,
}: PresetListScreenProps) {
  const { t } = useTranslation();
  const topInset = useScreenTopInset();
  // iOS 구독 추가 시트 안이면 38 모서리 바탕을 직접 그림 (navigations/MainStack.tsx)
  const inSheet = useInSheet();
  const bottomPadding = useBottomContentPadding(32);
  const title = t("presetList.title");
  const closeLabel = t("common.close");

  const header = IS_ANDROID ? (
    <TopAppBar title={title} navigation={{ kind: "close", label: closeLabel, onPress: onClose }} />
  ) : (
    <View className="pt-3 pb-1">
      <NavBar title={title} leading={{ kind: "text", label: closeLabel, onPress: onClose }} />
    </View>
  );

  const manualRow = <ManualRow label={t("presetList.manualRow")} onPress={onPressManual} />;

  let body: ReactNode;
  if (status === "loading") {
    const rows = Array.from({ length: PLACEHOLDER_ROWS }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: 내용 없는 고정 개수 자리 표시
      <PlaceholderRow key={i} />
    ));
    body = (
      <View
        className="mt-3"
        accessible
        accessibilityLabel={t("presetList.loadingA11y")}
        accessibilityState={{ busy: true }}
      >
        {IS_ANDROID ? rows : <ListGroup>{rows}</ListGroup>}
      </View>
    );
  } else if (status === "error") {
    body = (
      <View>
        <View className="items-center pt-12 pb-8">
          <Message text={t("presetList.loadError")} />
          <Button label={t("presetList.retry")} onPress={onRetry} className="mt-5" />
        </View>
        {manualRow}
      </View>
    );
  } else if (groups.length === 0) {
    // 검색 결과가 없음 (받은 목록이 빈 경우는 로직에서 error로 바꿔 넘김)
    body = (
      <View>
        <View className="pt-12 pb-8">
          <Message text={t("presetList.noResults")} />
        </View>
        {manualRow}
      </View>
    );
  } else {
    body = (
      <View>
        {groups.map((group, i) => (
          <Group key={group.category} title={group.label} first={i === 0}>
            {group.rows.map((row) => (
              <PresetRow key={row.id} row={row} onPress={() => onPressService(row.id)} />
            ))}
          </Group>
        ))}
        <View className={IS_ANDROID ? "mt-4" : "mt-6"}>{manualRow}</View>
      </View>
    );
  }

  return (
    <View
      className={`flex-1 ${IS_ANDROID ? "bg-surface" : "bg-background"} ${inSheet ? "rounded-t-sheet overflow-hidden" : ""}`}
      style={{ paddingTop: topInset }}
    >
      {header}
      <SearchField
        value={query}
        onChangeText={onChangeQuery}
        placeholder={t("presetList.searchPlaceholder")}
        clearLabel={t("presetList.clearSearch")}
      />
      {/* Android는 화면 끝까지 그리므로(edge-to-edge) 키보드만큼 아래를 비움. iOS는 스크롤 인셋으로 처리 */}
      <KeyboardAvoidingView className="flex-1" behavior={IS_ANDROID ? "padding" : undefined}>
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingBottom: bottomPadding }}
        >
          {body}
        </ScrollView>
      </KeyboardAvoidingView>
      <PresetConfirmSheet {...confirmSheet} />
    </View>
  );
}
