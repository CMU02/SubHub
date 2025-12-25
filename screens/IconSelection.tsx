import {
  useNavigation,
  useRoute,
  RouteProp,
  CommonActions,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { useTheme } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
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

export default function IconSelection() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "IconSelection">>();
  const insets = useSafeAreaInsets();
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
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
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
