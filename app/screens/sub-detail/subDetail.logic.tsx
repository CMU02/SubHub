// 구독 상세 v2: 보기 ↔ 수정 상태, 입력 검사, 저장·삭제 흐름
// - 보기: 머리 카드(작은 노선) + 결제 정보·기본 정보 + 구독 삭제
// - 수정: 같은 화면에서 폼으로 바뀜. iOS 취소/완료, Android ✕/저장. 오류가 보이면 확인 버튼을 막음
// - 수정 중 뒤로(Android 뒤로 키)는 화면을 닫지 않고 수정만 취소. iOS는 수정 중 밀어서 뒤로를 막음
// - 삭제 확인: iOS는 OS 액션 시트, Android는 M3 대화상자. 삭제 뒤 상세를 연 탭 스택의 이전 화면으로 돌아가 확인 알림(Notice/Snackbar)
// - 홈·결제 예정·분석 탭 스택 안에 쌓여 하단 탭 바가 보임 (navigations/TabStacks.tsx)

import { type RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";
// biome-ignore lint/correctness/useReactNativePlatformComponents: ActionSheetIOS는 Platform.OS === "ios"일 때만 부름
import { ActionSheetIOS, Alert, BackHandler, Platform } from "react-native";
import { useCSSVariable } from "uniwind";
import { useTheme } from "../../context/ThemeProvider";
import {
  buildUpdateInput,
  type FormErrors,
  formFromSubscription,
  hasErrors,
  type SubscriptionForm,
  sanitizeDayInput,
  sanitizePriceInput,
  validateForm,
} from "../../domain/subscriptionForm";
import { useTranslation } from "../../hooks/useTranslation";
import type { DetailStackList, TabStackNavigationProp } from "../../navigations/types";
import { showNotice } from "../../stores/useNoticeStore";
import SubDetailScreen, { type DetailMenuKey } from "./subDetail.screen";
import { useSubscriptionDetail } from "./useSubscriptionDetail";

type DevSample = typeof import("./devSample");
const dev: DevSample | null = __DEV__ ? require("./devSample") : null;

const IS_IOS = Platform.OS === "ios";

export type FormField = keyof SubscriptionForm;
type ErrorField = keyof FormErrors;

const SubDetailLogic = () => {
  const navigation = useNavigation<TabStackNavigationProp<DetailStackList, "SubscriptionDetail">>();
  const route = useRoute<RouteProp<DetailStackList, "SubscriptionDetail">>();
  const { subscriptionId, selectedIconId } = route.params;
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const brandInk = useCSSVariable("--color-brand-ink") as string;
  const data = useSubscriptionDetail(subscriptionId);
  const { subscription } = data;

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<SubscriptionForm | null>(null);
  // 사용자가 건드린 칸만 오류를 보여 줌. 저장을 누르면 모든 오류를 보여 줌
  const [dirty, setDirty] = useState<ReadonlySet<ErrorField>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openMenu, setOpenMenu] = useState<DetailMenuKey | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  const errors = form ? validateForm(form) : {};
  const shownErrors: FormErrors = Object.fromEntries(
    Object.entries(errors).filter(([field]) => submitted || dirty.has(field as ErrorField)),
  );

  const startEdit = useCallback(() => {
    if (!subscription) return;
    setForm(formFromSubscription(subscription));
    setDirty(new Set());
    setSubmitted(false);
    setEditing(true);
  }, [subscription]);

  const cancelEdit = useCallback(() => {
    setEditing(false);
    setOpenMenu(null);
    setForm(null);
  }, []);

  const update = useCallback(<K extends FormField>(field: K, value: SubscriptionForm[K]) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (field === "serviceName" || field === "price" || field === "paymentDate") {
      setDirty((prev) => new Set(prev).add(field as ErrorField));
    }
  }, []);

  const changePrice = (text: string) => {
    if (!form) return;
    update("price", sanitizePriceInput(text, form.currency));
  };

  const changeCurrency = (currency: string) => {
    if (!form) return;
    // 원·엔으로 바꾸면 소수점 아래를 버림
    setForm({ ...form, currency, price: sanitizePriceInput(form.price, currency) });
  };

  const changeDay = (text: string) => update("paymentDate", sanitizeDayInput(text));

  // 아이콘 선택 화면에서 돌아오면 고른 아이콘을 폼에 반영
  // (반영한 뒤 파라미터를 지워, 취소 후 같은 아이콘을 다시 골라도 반영되게 함)
  useEffect(() => {
    if (!selectedIconId) return;
    setForm((prev) => (prev ? { ...prev, icon: selectedIconId } : prev));
    navigation.setParams({ selectedIconId: undefined });
  }, [selectedIconId, navigation]);

  const save = async () => {
    if (!form || !subscription || saving) return;
    if (hasErrors(errors)) {
      setSubmitted(true);
      return;
    }
    setSaving(true);
    try {
      const updated = await data.save(buildUpdateInput(form, subscription));
      if (!updated) {
        Alert.alert(t("common.error"), t("detail.saveError"));
        return;
      }
      cancelEdit();
      showNotice(t("detail.saved"));
    } catch (error) {
      console.error("구독 저장 오류:", error);
      Alert.alert(t("common.error"), t("detail.saveError"));
    } finally {
      setSaving(false);
    }
  };

  // 지금 탭의 스택에서 한 단계 뒤로 (탭 스택의 첫 화면 위에만 쌓이므로 항상 돌아갈 화면이 있음)
  const goBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const confirmDelete = useCallback(async () => {
    setDeleteOpen(false);
    if (!subscription) return;
    const ok = await data.remove();
    if (!ok) {
      Alert.alert(t("common.error"), t("detail.deleteError"));
      return;
    }
    showNotice(t("detail.deleted"));
    goBack();
  }, [subscription, data, t, goBack]);

  const askDelete = useCallback(() => {
    if (!subscription) return;
    if (!IS_IOS) {
      setDeleteOpen(true);
      return;
    }
    // iOS: 아래에서 올라오는 OS 액션 시트 (Figma detail-delete-ios). 취소는 brand-ink, 삭제는 OS 위험 색
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: t("detail.deleteTitle", { name: subscription.serviceName }),
        message: t("detail.deleteMessage"),
        options: [t("detail.delete"), t("detail.cancel")],
        destructiveButtonIndex: 0,
        cancelButtonIndex: 1,
        tintColor: brandInk,
        userInterfaceStyle: isDark ? "dark" : "light",
      },
      (index) => {
        if (index === 0) confirmDelete();
      },
    );
  }, [subscription, t, brandInk, isDark, confirmDelete]);

  // 수정 중에는 밀어서 뒤로를 막고(iOS), 뒤로 키는 수정 취소로 바꿈(Android).
  // 뒤로 키는 화면이 스택 맨 아래여도 앱이 닫히지 않도록 BackHandler로 먼저 받음.
  // 다른 탭으로 옮겨도 이 상세는 자기 탭 스택에 남아 있으므로, 보이는 화면일 때만 뒤로 키를 가져감
  // 화면을 빼는 다른 동작(Android 같은 탭 다시 누르기 등)도 막고 수정만 취소.
  // iOS는 같은 탭 다시 누르기를 OS가 직접 첫 화면까지 꺼낸 뒤 알려 주므로 막으면 화면과 상태가 어긋남 → 막지 않음(수정 내용은 버려짐)
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !editing });
    if (!editing) return;
    const removeListener = navigation.addListener("beforeRemove", (e) => {
      if (IS_IOS) return;
      e.preventDefault();
      cancelEdit();
    });
    const backHandler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!navigation.isFocused()) return false;
      cancelEdit();
      return true;
    });
    return () => {
      removeListener();
      backHandler.remove();
    };
  }, [navigation, editing, cancelEdit]);

  // 개발 샘플: 앱을 켤 때 정한 상태(수정·수정 오류·삭제 확인)로 한 번 엶
  const launchAppliedRef = useRef(false);
  useEffect(() => {
    if (launchAppliedRef.current || data.status !== "ready" || !subscription) return;
    launchAppliedRef.current = true;
    if (
      data.initialMode === "edit" ||
      data.initialMode === "error" ||
      data.initialMode === "menu"
    ) {
      const initial = formFromSubscription(subscription);
      setForm(data.initialMode === "error" ? { ...initial, price: "0" } : initial);
      setDirty(new Set(data.initialMode === "error" ? (["price"] as ErrorField[]) : []));
      setEditing(true);
      // 다시 그려지며 effect가 정리돼도 한 번은 열리도록 타이머를 지우지 않음 (개발 전용)
      if (data.initialMode === "menu") setTimeout(() => setOpenMenu("category"), 800);
    } else if (data.initialMode === "delete") {
      setTimeout(askDelete, 600);
    }
  }, [data.status, data.initialMode, subscription, askDelete]);

  // 개발 빌드: 제목을 길게 누르면 다음 샘플
  const devCycleSample = dev?.isDevId(subscriptionId)
    ? () => navigation.setParams({ subscriptionId: dev.nextDevSampleId(subscriptionId) })
    : undefined;

  return (
    <SubDetailScreen
      data={data}
      editing={editing}
      form={form}
      errors={shownErrors}
      saveDisabled={saving || Object.keys(shownErrors).length > 0}
      openMenu={openMenu}
      onOpenMenuChange={setOpenMenu}
      onBack={goBack}
      onEdit={startEdit}
      onCancelEdit={cancelEdit}
      onSave={save}
      onDelete={askDelete}
      onChangeName={(text) => update("serviceName", text)}
      onChangeCategory={(value) => update("category", value)}
      onChangeCurrency={changeCurrency}
      onChangePrice={changePrice}
      onChangeCycle={(value) => update("billingCycle", value)}
      onChangeDay={changeDay}
      onChangeWeekday={(value) => update("paymentWeekday", value)}
      onChangePaymentMethod={(value) => update("paymentMethod", value)}
      onOpenIcon={() =>
        form &&
        navigation.navigate("IconSelection", {
          selectedIconId: form.icon,
          serviceName: form.serviceName.trim() || subscription?.serviceName,
          color: form.color,
        })
      }
      colorModal={{
        visible: colorOpen,
        open: () => setColorOpen(true),
        close: () => setColorOpen(false),
        onSelect: (color) => update("color", color),
      }}
      deleteDialog={{ open: deleteOpen, onOpenChange: setDeleteOpen, onConfirm: confirmDelete }}
      onLongPressTitle={devCycleSample}
    />
  );
};

export default SubDetailLogic;
