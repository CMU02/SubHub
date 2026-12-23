// 설정 v2 (Figma settings, DESIGN.md Layout → Tab screens, Lists, Selection)
// 큰 제목(iOS) / 탑 앱 바(Android) "설정" 아래 섹션마다 머리(Callout Strong ink) + 묶음 목록
// - 프로필: 닉네임 (iOS Push 행 값 / Android 두 줄 행) → 시트(iOS) / 대화상자(Android)
// - 언어: English / 한국어 / 日本語 (iOS brand-ink 체크 / Android 라디오)
// - 통화: "표시 통화 · 원 (₩)" 행 → 시트에서 원 / 달러 / 엔 고르기 (언어와 같은 체크·라디오 행)
// - 테마: 라이트 / 다크 / 시스템 (iOS 기본 세그먼트를 surface 카드에 / Android M3 segmented buttons)
// - AI 촬영 횟수: AI 촬영 카드 (모두 남음 / 줄어듦 + 광고 보고 1회 더 받기)
// - 정보: 버전, 개인정보처리방침, 광고 개인정보 보호 옵션(동의 대상 지역에서만)
// - 맨 아래 따로 떨어진 위험 행 "모든 데이터 삭제" → 확인(iOS alert / Android dialog)
import { useScrollToTop } from "@react-navigation/native";
import { type ReactNode, useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AIPhotoCard from "../../components/AIPhotoCard";
import ConfirmDialog from "../../components/ConfirmDialog";
import CurrencyPicker from "../../components/CurrencyPicker";
import { DestructiveRow, InfoRow } from "../../components/InfoRow";
import InlineTitleBar from "../../components/InlineTitleBar";
import ListGroup from "../../components/ListGroup";
import { ChoiceRow, PushRow } from "../../components/ListRow";
import NicknameEditor, { NICKNAME_MAX_LENGTH } from "../../components/NicknameEditor";
import SectionHeader from "../../components/SectionHeader";
import Segmented from "../../components/Segmented";
import TabHeader from "../../components/TabHeader";
import type { ThemePreference } from "../../context/ThemeProvider";
import type { DisplayCurrency } from "../../domain/money";
import { useTranslation } from "../../hooks/useTranslation";
import type { SupportedLocale } from "../../locales";
import { useBottomContentPadding } from "../../navigations/tabBarInset";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그 (screens/settings/devSample.ts)
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

// 언어 이름은 그 언어로 씀 (Figma)
const LANGUAGES: { code: SupportedLocale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ko", label: "한국어" },
  { code: "ja", label: "日本語" },
];

export interface SettingsScreenProps {
  nickname: string;
  /** 닉네임이 비었을 때 보여 줄 이름 */
  nicknameFallback: string;
  nicknameEditor: {
    open: boolean;
    onOpen: () => void;
    onCancel: () => void;
    onSave: (nickname: string) => void;
  };
  locale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
  /** 합계·환산 줄의 통화 */
  currency: {
    value: DisplayCurrency;
    pickerOpen: boolean;
    onOpen: () => void;
    onClose: () => void;
    onSelect: (currency: DisplayCurrency) => void;
  };
  themePreference: ThemePreference;
  onChangeTheme: (preference: ThemePreference) => void;
  aiPhoto: {
    count: number;
    maxCount: number;
    refillsLeft: number;
    isAdLoading: boolean;
    onWatchAd: () => void;
  };
  version: string;
  onOpenPrivacyPolicy: () => void;
  /** 광고 개인정보 보호 옵션 행 (동의 대상 지역에서만 보임) */
  adPrivacy: { visible: boolean; onOpen: () => void };
  deleteAll: {
    open: boolean;
    onAsk: () => void;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
  };
}

/** 섹션: 머리 + 내용. 섹션 사이는 24 */
function Section({
  title,
  first,
  children,
}: {
  title: string;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <View className={first ? "ios:mt-8 android:mt-6" : "mt-6"}>
      <SectionHeader title={title} />
      {children}
    </View>
  );
}

export default function SettingsScreen(props: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(16);
  const { t } = useTranslation();
  const scrollY = useSharedValue(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const animatedScrollRef = useRef<Animated.ScrollView>(null);
  // 지금 탭을 다시 누르면 맨 위로
  useScrollToTop(IS_ANDROID ? scrollRef : animatedScrollRef);
  useEffect(() => {
    if (!DEV_SCROLL_TO_END) return;
    const id = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
      animatedScrollRef.current?.scrollToEnd({ animated: false });
    }, 600);
    return () => clearTimeout(id);
  }, []);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const title = t("settings.title");
  const themeOptions = [
    { value: "light" as const, label: t("settings.themeLight") },
    { value: "dark" as const, label: t("settings.themeDark") },
    { value: "system" as const, label: t("settings.themeSystem") },
  ];

  const content = (
    <>
      <TabHeader title={title} />

      <Section title={t("settings.profile")} first>
        <ListGroup separatorInset="inset">
          <PushRow
            label={t("settings.nickname")}
            value={props.nickname || props.nicknameFallback}
            onPress={props.nicknameEditor.onOpen}
            accessibilityHint={t("settings.nicknameEditHint")}
          />
        </ListGroup>
      </Section>

      <Section title={t("settings.language")}>
        <ListGroup separatorInset="inset">
          {LANGUAGES.map((lang) => (
            <ChoiceRow
              key={lang.code}
              label={lang.label}
              selected={props.locale === lang.code}
              onPress={() => props.onChangeLocale(lang.code)}
              groupLabel={t("settings.language")}
            />
          ))}
        </ListGroup>
      </Section>

      <Section title={t("settings.currency")}>
        <ListGroup separatorInset="inset">
          <PushRow
            label={t("settings.currencyRow")}
            value={t(`settings.currencyOptions.${props.currency.value}`)}
            onPress={props.currency.onOpen}
            accessibilityHint={t("settings.currencyHint")}
          />
        </ListGroup>
      </Section>

      <Section title={t("settings.theme")}>
        {IS_ANDROID ? (
          <View className="px-4">
            <Segmented
              options={themeOptions}
              value={props.themePreference}
              onChange={props.onChangeTheme}
              groupLabel={t("settings.theme")}
            />
          </View>
        ) : (
          // iOS: 기본 세그먼트를 surface 카드 안에 (Figma 카드 60, 안쪽 8)
          <View className="mx-4 p-2 rounded-panel bg-surface">
            <Segmented
              options={themeOptions}
              value={props.themePreference}
              onChange={props.onChangeTheme}
              groupLabel={t("settings.theme")}
            />
          </View>
        )}
      </Section>

      <Section title={t("aiPhoto.remainingCount")}>
        <AIPhotoCard
          count={props.aiPhoto.count}
          maxCount={props.aiPhoto.maxCount}
          refillsLeft={props.aiPhoto.refillsLeft}
          isAdLoading={props.aiPhoto.isAdLoading}
          onWatchAd={props.aiPhoto.onWatchAd}
        />
      </Section>

      <Section title={t("settings.about")}>
        <ListGroup separatorInset="inset">
          <InfoRow label={t("settings.version")} value={props.version} />
          <PushRow label={t("settings.privacyPolicy")} onPress={props.onOpenPrivacyPolicy} />
          {props.adPrivacy.visible ? (
            <PushRow label={t("settings.adPrivacyOptions")} onPress={props.adPrivacy.onOpen} />
          ) : null}
        </ListGroup>
      </Section>

      {/* 위험 행은 다른 행과 떨어뜨려 따로 둠 */}
      <View className="mt-8">
        <ListGroup>
          <DestructiveRow
            label={t("settings.deleteAll")}
            onPress={props.deleteAll.onAsk}
            accessibilityHint={t("settings.deleteAllHint")}
          />
        </ListGroup>
      </View>
    </>
  );

  const contentContainerStyle = { paddingTop: insets.top, paddingBottom: bottomPadding };

  return (
    <View className="flex-1 bg-background">
      {IS_ANDROID ? (
        <>
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={contentContainerStyle}
          >
            {content}
          </ScrollView>
          {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
          <View
            className="absolute top-0 left-0 right-0 bg-background"
            style={{ height: insets.top }}
          />
        </>
      ) : (
        <>
          <Animated.ScrollView
            ref={animatedScrollRef}
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            contentContainerStyle={contentContainerStyle}
            scrollEventThrottle={16}
            onScroll={onScroll}
          >
            {content}
          </Animated.ScrollView>
          {/* 큰 제목이 가려지면 inline 제목, 상태 표시줄 자리는 늘 바탕색 */}
          <InlineTitleBar title={title} topInset={insets.top} scrollY={scrollY} />
        </>
      )}

      <NicknameEditor
        visible={props.nicknameEditor.open}
        initialValue={props.nickname}
        onCancel={props.nicknameEditor.onCancel}
        onSave={props.nicknameEditor.onSave}
        labels={{
          title: t("settings.nickname"),
          placeholder: t("settings.nicknamePlaceholder"),
          cancel: t("common.cancel"),
          save: t("common.save"),
          clear: t("settings.nicknameClear"),
          hint: t("settings.nicknameHint", { max: String(NICKNAME_MAX_LENGTH) }),
        }}
      />

      <CurrencyPicker
        visible={props.currency.pickerOpen}
        value={props.currency.value}
        onSelect={props.currency.onSelect}
        onClose={props.currency.onClose}
        labels={{
          title: t("settings.currency"),
          close: t("common.close"),
          footer: t("settings.currencyFooter"),
          option: (code) => t(`settings.currencyOptions.${code}`),
        }}
      />

      <ConfirmDialog
        isOpen={props.deleteAll.open}
        onOpenChange={props.deleteAll.onOpenChange}
        title={t("settings.deleteAllTitle")}
        message={t("settings.deleteAllMessage")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={props.deleteAll.onConfirm}
      />
    </View>
  );
}
