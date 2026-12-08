// 개인정보처리방침 v2 (Figma settings-privacy). 설정 탭 스택에 쌓여 하단 탭 바가 보임
// - 머리: iOS 유리 내비게이션 바(뒤로 원 + 가운데 제목) / Android M3 탑 앱 바(← + 제목)
// - 본문: 20 여백, 시행일(Footnote ink-3) → 머리말 → 항목마다 제목(Headline ink) + 본문(Body Reading 16/26 ink)
//   카메라 약속은 체크(ink-2), 나머지 목록은 점(ink-3). 문의처는 surface 카드
// - 법률 문서라 본문은 합니다체를 그대로 둠 (DESIGN.md 해요체 규칙의 예외)

import { useNavigation } from "@react-navigation/native";
import { Check } from "lucide-react-native";
import { type ReactNode, useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NavBar from "../components/NavBar";
import TopAppBar from "../components/TopAppBar";
import { useTokenColors } from "../components/useTokenColors";
import { useTranslation } from "../hooks/useTranslation";
import { useBottomContentPadding } from "../navigations/tabBarInset";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그 (screens/settings/devSample.ts)
const DEV_SCROLL_TO_END: boolean = __DEV__
  ? require("./settings/devSample").DEV_SCROLL_TO_END
  : false;

function Heading({ children }: { children: string }) {
  return (
    <Text className="type-headline text-ink mt-8 mb-2" accessibilityRole="header">
      {children}
    </Text>
  );
}

function Paragraph({ children }: { children: string }) {
  // 한글은 어절 단위로 줄을 바꿈 (iOS)
  return (
    <Text className="type-body-reading text-ink" lineBreakStrategyIOS="hangul-word">
      {children}
    </Text>
  );
}

/** 목록 한 줄: 앞쪽 표시(체크 또는 점) + 본문. 표시는 첫 줄 가운데에 맞춤 */
function Item({ mark, children }: { mark: ReactNode; children: string }) {
  return (
    <View className="flex-row gap-2.5 mt-2">
      <View className="w-4 h-[26px] items-center justify-center" importantForAccessibility="no">
        {mark}
      </View>
      <Text className="type-body-reading text-ink flex-1" lineBreakStrategyIOS="hangul-word">
        {children}
      </Text>
    </View>
  );
}

const Dot = () => <View className="size-1 rounded-full bg-ink-3" />;

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  // 설정 탭 스택 안에 있어 하단 탭 바가 보이므로 그만큼 비움
  const bottomPadding = useBottomContentPadding(32);
  const { t } = useTranslation();
  const { ink2 } = useTokenColors();
  const title = t("settings.privacyPolicy");
  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };
  const check = <Check size={16} strokeWidth={2} color={ink2} />;
  const p = (key: string) => t(`privacyPolicy.${key}`);
  const scrollRef = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    if (!DEV_SCROLL_TO_END) return;
    const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 600);
    return () => clearTimeout(id);
  }, []);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {IS_ANDROID ? (
        <TopAppBar
          title={title}
          navigation={{ kind: "back", label: t("common.back"), onPress: goBack }}
        />
      ) : (
        <View className="pt-1 pb-1">
          <NavBar
            title={title}
            leading={{ kind: "back", label: t("common.back"), onPress: goBack }}
          />
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: bottomPadding,
        }}
      >
        <Text className="type-footnote text-ink-3">{p("effectiveDate")}</Text>
        <View className="mt-3">
          <Paragraph>{p("intro")}</Paragraph>
        </View>

        {/* 1. 개인정보 수집 안내 */}
        <Heading>{p("section1Title")}</Heading>
        <Paragraph>{p("section1Content")}</Paragraph>

        {/* 2. 카메라 및 사진 접근 안내 */}
        <Heading>{p("section2Title")}</Heading>
        <Paragraph>{p("section2Intro")}</Paragraph>
        <Item mark={check}>{p("section2Purpose")}</Item>
        <Item mark={check}>{p("section2Promise1")}</Item>
        <Item mark={check}>{p("section2Promise2")}</Item>
        <Item mark={check}>{p("section2Promise3")}</Item>
        <Item mark={check}>{p("section2Promise4")}</Item>

        {/* 개인정보의 제3자 제공 */}
        <Text className="type-callout-strong text-ink mt-5 mb-0.5" accessibilityRole="header">
          {p("section2ThirdPartyTitle")}
        </Text>
        <Item mark={<Dot />}>{p("section2ThirdPartyProvider")}</Item>
        <Item mark={<Dot />}>{p("section2ThirdPartyPurpose")}</Item>
        <Item mark={<Dot />}>{p("section2ThirdPartyItems")}</Item>
        <Item mark={<Dot />}>{p("section2ThirdPartyRetention")}</Item>
        <Item mark={<Dot />}>{p("section2ThirdPartyTransfer")}</Item>
        <Item mark={<Dot />}>{p("section2ThirdPartyNote")}</Item>

        {/* 3. 사용자의 권리 */}
        <Heading>{p("section3Title")}</Heading>
        <Paragraph>{p("section3Intro")}</Paragraph>
        <Item mark={<Dot />}>{p("section3Right1")}</Item>
        <Item mark={<Dot />}>{p("section3Right2")}</Item>

        {/* 4. 문의 */}
        <Heading>{p("section4Title")}</Heading>
        <Paragraph>{p("section4Content")}</Paragraph>
        <View className="mt-3 px-4 py-3.5 rounded-panel bg-surface gap-1">
          <Text className="type-body text-ink" selectable>
            {`${p("developer")}: CMU02`}
          </Text>
          <Text className="type-body text-ink" selectable>
            {`${p("email")}: hyeonjun1968@naver.com`}
          </Text>
        </View>

        {/* 5. 개인정보처리방침의 변경 */}
        <Heading>{p("section5Title")}</Heading>
        <Paragraph>{p("section5Content")}</Paragraph>
      </ScrollView>
    </View>
  );
}
