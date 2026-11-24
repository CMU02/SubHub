// 루트 스택과 탭 스택이 함께 쓰는 화면 옵션
// - v2 화면은 화면 안에 내비게이션 바를 직접 그리므로 기본은 headerShown: false
// - v1 화면(구독 추가·아이콘 선택·개인정보 처리방침)은 화면별로 headerShown: true를 켜고 이 제목·뒤로 버튼을 씀
import type { ParamListBase, RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import LeftButton from "../components/LeftButton";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";

export function useStackScreenOptions(): (props: {
  route: RouteProp<ParamListBase>;
}) => NativeStackNavigationOptions {
  const theme = useColors();
  const { t } = useTranslation();

  const getHeader = (screenName: string) => {
    switch (screenName) {
      case "AddSubscription":
        return t("navigation.addSubscription");
      case "SubscriptionDetail":
        return t("navigation.subscriptionDetail");
      case "IconSelection":
        return t("design.selectIconTitle");
      case "PrivacyPolicy":
        return t("navigation.privacyPolicy");
    }
  };

  return ({ route }) => ({
    animation: "ios_from_right",
    headerShown: false,
    headerTitle: getHeader(route.name),
    headerTitleStyle: {
      fontFamily: "Paperlogy-Medium",
      color: theme.text,
    },
    headerStyle: {
      backgroundColor: theme.bg,
    },
    headerLeft: () => <LeftButton />,
  });
}
