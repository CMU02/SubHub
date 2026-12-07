// 아이콘 선택 v2 (Figma add-icon, DESIGN.md Selection → Grid picks)
// 위: 미리보기(지금 색의 36 타일 + 구독 이름 + "선택된 아이콘 · AI") → 분류별 52 칸 격자
// - iOS: 유리 뒤로 원 + 가운데 제목. 바탕 bg, 칸 surface. 구독 추가 시트 안에서도, 상세(탭 스택)에서도 열림
// - Android: 앱 바(← 아이콘 선택). 바탕 surface, 칸 surface-2
// 고른 칸: 2pt 민트(brand) 고리 + 오른쪽 위 민트 체크 배지. 누르면 고른 아이콘을 이전 화면 파라미터로 돌려주고 닫음

import { CommonActions, type RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Check } from "lucide-react-native";
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import {
  entertainmentIcons,
  financeIcons,
  type IconItem,
  lifestyleIcons,
  workIcons,
} from "../components/Icons";
import IconTile, { useIconName } from "../components/IconTile";
import NavBar from "../components/NavBar";
import TopAppBar from "../components/TopAppBar";
import { useTokenColors } from "../components/useTokenColors";
import { useTranslation } from "../hooks/useTranslation";
import { useBottomContentPadding, useInSheet, useScreenTopInset } from "../navigations/tabBarInset";
import type { IconSelectionParams } from "../navigations/types";

const IS_ANDROID = Platform.OS === "android";

const CELL = 52;
const COLUMNS = 5;
const GUTTER = 20;

const SECTIONS = [
  { key: "entertainment", icons: entertainmentIcons },
  { key: "lifestyle", icons: lifestyleIcons },
  { key: "work", icons: workIcons },
  { key: "finance", icons: financeIcons },
] as const;

// 상세(탭 스택)에서 열면 그 탭 스택에, 구독 추가에서 열면 추가 흐름 스택에 쌓임. 고른 아이콘은 같은 스택의 이전 화면 파라미터로 돌려줌
type IconSelectionList = { IconSelection: IconSelectionParams };

function IconCell({
  icon,
  selected,
  label,
  onPress,
}: {
  icon: IconItem;
  selected: boolean;
  label: string;
  onPress: () => void;
}) {
  const { ink, ink2, onBrand } = useTokenColors();
  const Glyph = icon.Icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: CELL, height: CELL }}
      className="active:opacity-70"
    >
      <View
        className={`flex-1 rounded-tile items-center justify-center ${IS_ANDROID ? "bg-surface-2" : "bg-surface"}`}
      >
        <Glyph size={24} color={selected ? ink : ink2} />
      </View>
      {selected ? (
        <>
          {/* 칸에서 3 떨어진 2pt 민트 고리 */}
          <View
            className="absolute -inset-[5px] rounded-[15px] border-2 border-brand"
            pointerEvents="none"
          />
          <View
            className="absolute -top-[9px] -right-[9px] size-[18px] rounded-full bg-brand items-center justify-center"
            pointerEvents="none"
          >
            <Check size={12} strokeWidth={3} color={onBrand} />
          </View>
        </>
      ) : null}
    </Pressable>
  );
}

export default function IconSelection() {
  const navigation = useNavigation<NativeStackNavigationProp<IconSelectionList, "IconSelection">>();
  const route = useRoute<RouteProp<IconSelectionList, "IconSelection">>();
  const { t } = useTranslation();
  const iconName = useIconName();
  const topInset = useScreenTopInset();
  // iOS 구독 추가 시트 안이면 38 모서리 바탕을 직접 그림 (navigations/MainStack.tsx)
  const inSheet = useInSheet();
  // 탭 안에서 열리면 하단 탭 바가 보이므로 그만큼 비움
  const bottomPadding = useBottomContentPadding(24);
  const { width } = useWindowDimensions();
  const { selectedIconId, serviceName, color } = route.params;
  const title = t("design.selectIconTitle");
  // 다섯 칸이 양쪽 20 안에 꽉 차도록 사이 간격을 계산 (393pt에서 23, 412dp에서 28)
  const gap = Math.max(12, Math.floor((width - GUTTER * 2 - CELL * COLUMNS) / (COLUMNS - 1)));

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  const handleSelect = (iconId: string) => {
    // 이전 화면 파라미터에 고른 아이콘을 넣고 이 화면을 뺌
    navigation.dispatch((state) => {
      const routes = state.routes.slice(0, -1);
      if (routes.length === 0) return CommonActions.goBack();
      const last = routes[routes.length - 1];
      return CommonActions.reset({
        ...state,
        routes: [
          ...routes.slice(0, -1),
          { ...last, params: { ...(last.params as object), selectedIconId: iconId } },
        ],
        index: routes.length - 1,
      });
    });
  };

  const caption = t("design.selectedIconCaption", { name: iconName(selectedIconId) });

  return (
    <View
      className={`flex-1 ${IS_ANDROID ? "bg-surface" : "bg-background"} ${inSheet ? "rounded-t-sheet overflow-hidden" : ""}`}
      style={{ paddingTop: topInset }}
    >
      {IS_ANDROID ? (
        <TopAppBar
          title={title}
          navigation={{ kind: "back", label: t("detail.back"), onPress: goBack }}
        />
      ) : (
        <View className={inSheet ? "pt-3 pb-1" : "pt-1 pb-1"}>
          <NavBar
            title={title}
            leading={{ kind: "back", label: t("detail.back"), onPress: goBack }}
          />
        </View>
      )}

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: bottomPadding }}
      >
        <View
          className="flex-row items-center gap-3 px-5"
          accessible
          accessibilityLabel={[serviceName, caption].filter(Boolean).join(", ")}
        >
          <IconTile color={color} icon={selectedIconId} />
          <View className="flex-1 min-w-0">
            {serviceName ? (
              <Text className="type-body-strong text-ink" numberOfLines={1}>
                {serviceName}
              </Text>
            ) : null}
            <Text
              className={serviceName ? "type-footnote text-ink-2" : "type-body-strong text-ink"}
              numberOfLines={1}
            >
              {caption}
            </Text>
          </View>
        </View>

        {SECTIONS.map((section, i) => (
          <View key={section.key} className={i === 0 ? "mt-4" : "mt-5"}>
            <Text className="type-callout-strong text-ink px-5" accessibilityRole="header">
              {t(`iconCategories.${section.key}`)}
            </Text>
            <View className="flex-row flex-wrap px-5 mt-3.5" style={{ columnGap: gap, rowGap: 22 }}>
              {section.icons.map((icon) => {
                const selected = icon.id === selectedIconId;
                const name = iconName(icon.id);
                return (
                  <IconCell
                    key={icon.id}
                    icon={icon}
                    selected={selected}
                    label={selected ? t("design.selected", { name }) : name}
                    onPress={() => handleSelect(icon.id)}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
