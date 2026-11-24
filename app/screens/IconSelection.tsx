import {
  useNavigation,
  useRoute,
  RouteProp,
  CommonActions,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import styled from "styled-components";
import { useTheme } from "../context/ThemeProvider";
import type { IconSelectionParams } from "../navigations/types";
import { useBottomContentPadding } from "../navigations/tabBarInset";
import {
  entertainmentIcons,
  lifestyleIcons,
  workIcons,
  financeIcons,
  IconItem,
} from "../components/Icons";
import { useTranslation } from "../hooks/useTranslation";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const Section = styled(View)`
  padding: 20px;
`;

const SectionTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 18px;
  margin-bottom: 16px;
`;

const IconGrid = styled(View)`
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16px;
`;

const IconButton = styled(TouchableOpacity)<{
  $isSelected: boolean;
  $bgColor: string;
  $borderColor: string;
}>`
  width: 72px;
  height: 72px;
  border-radius: 16px;
  background-color: ${(props) => props.$bgColor};
  border-width: 2px;
  border-color: ${(props) => props.$borderColor};
  justify-content: center;
  align-items: center;
`;

// 상세에서 열면 그 탭 스택에, 구독 추가에서 열면 루트 스택에 쌓임. 고른 아이콘은 같은 스택의 이전 화면 파라미터로 돌려줌
type IconSelectionList = { IconSelection: IconSelectionParams };

export default function IconSelection() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<IconSelectionList, "IconSelection">>();
  const route = useRoute<RouteProp<IconSelectionList, "IconSelection">>();
  // 탭 안에서 열리면 하단 탭 바가 보이므로 그만큼 비움
  const bottomPadding = useBottomContentPadding(20);
  const { t } = useTranslation();

  const { selectedIconId } = route.params;

  const handleSelectIcon = (iconId: string) => {
    // 선택된 아이콘 ID를 이전 화면으로 전달하고 돌아가기
    // CommonActions를 사용하여 이전 화면의 params를 업데이트하고 현재 화면 제거
    navigation.dispatch((state) => {
      // 현재 화면(IconSelection)을 제거한 routes
      const routes = state.routes.slice(0, -1);

      if (routes.length === 0) {
        return CommonActions.goBack();
      }

      // 이전 화면의 params에 selectedIconId 추가
      const lastRoute = routes[routes.length - 1];
      const updatedLastRoute = {
        ...lastRoute,
        params: {
          ...(lastRoute.params as object),
          selectedIconId: iconId,
        },
      };

      return CommonActions.reset({
        ...state,
        routes: [...routes.slice(0, -1), updatedLastRoute],
        index: routes.length - 1,
      });
    });
  };

  const renderIcon = (icon: IconItem) => {
    const IconComponent = icon.Icon;
    const isSelected = selectedIconId === icon.id;

    return (
      <IconButton
        key={icon.id}
        onPress={() => handleSelectIcon(icon.id)}
        $isSelected={isSelected}
        $bgColor={
          isSelected ? icon.color + "20" : isDark ? "#2C2C2E" : "#F9F9F9"
        }
        $borderColor={isSelected ? icon.color : theme.text + "20"}
      >
        <IconComponent size={36} color={icon.color} />
      </IconButton>
    );
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentContainer
        contentContainerStyle={{ paddingBottom: bottomPadding }}
      >
        {/* 엔터테인먼트 & 여가 섹션 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("iconCategories.entertainment")}
          </SectionTitle>
          <IconGrid>{entertainmentIcons.map(renderIcon)}</IconGrid>
        </Section>

        {/* 생활 & 쇼핑 섹션 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("iconCategories.lifestyle")}
          </SectionTitle>
          <IconGrid>{lifestyleIcons.map(renderIcon)}</IconGrid>
        </Section>

        {/* 업무 & 디지털 섹션 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("iconCategories.work")}
          </SectionTitle>
          <IconGrid>{workIcons.map(renderIcon)}</IconGrid>
        </Section>

        {/* 금융 & 기타 섹션 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("iconCategories.finance")}
          </SectionTitle>
          <IconGrid>{financeIcons.map(renderIcon)}</IconGrid>
        </Section>
      </ContentContainer>
    </Container>
  );
}
