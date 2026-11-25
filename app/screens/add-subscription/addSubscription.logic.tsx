// 구독 추가 v2: 폼 상태, 입력 검사, 저장 흐름
// - 사진 촬영(CameraCapture)이 넘긴 값으로 시작하면 실제로 채운 칸에만 "AI로 채움". 그 칸을 고치면 표시를 지움
// - 오류는 건드린 칸만 보여 주고, [추가]/[저장]을 누르면 모두 보여 줌 (버튼은 막지 않음: Figma add-form-error)
// - 저장: 구독을 만들고 → 알림이 켜져 있으면 결제 알림 예약 → 목록 새로 읽기 → 확인 알림 → 홈 탭으로 돌아가 새 정류장 표시
// - iOS 시트는 고친 내용이 있으면 밀어서 닫기를 막음 ([취소]로만 닫힘)

import { type RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { startOfDay } from "../../domain/billing";
import { convertMoney, formatMoney } from "../../domain/money";
import {
  type AiFilledField,
  buildCreateInput,
  type FormErrors,
  finishPriceInput,
  hasErrors,
  newSubscriptionForm,
  parsePriceInput,
  type SubscriptionForm,
  sanitizeDayInput,
  sanitizePriceInput,
  validateForm,
} from "../../domain/subscriptionForm";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useTranslation } from "../../hooks/useTranslation";
import type { AddFlowNavigationProp, AddFlowStackList } from "../../navigations/types";
import { schedulePaymentNotification } from "../../services/notificationService";
import { createSubscription } from "../../services/subscriptionService";
import { useAddCompletionStore } from "../../stores/useAddCompletionStore";
import { showNotice } from "../../stores/useNoticeStore";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { FALLBACK_RATES } from "../../types/Currency";
import { fxNoteFor } from "../../utils/subscriptionLabels";
import AddSubscriptionScreen, { type AddMenuKey } from "./addSubscription.screen";

type DevSample = typeof import("./devSample");
// 개발 빌드에서만 샘플 모듈을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const dev: DevSample | null = __DEV__ ? require("./devSample") : null;
const devRates = (): typeof FALLBACK_RATES | null =>
  __DEV__ ? require("../home/devSample").RATES : null;

type ErrorField = keyof FormErrors;

/** 고친 칸 → 지울 "AI로 채움" 표시 */
const PROVENANCE_OF: Partial<Record<keyof SubscriptionForm, AiFilledField>> = {
  serviceName: "serviceName",
  category: "category",
  price: "price",
  currency: "price",
  billingCycle: "billingCycle",
  paymentDate: "paymentDate",
  paymentWeekday: "paymentDate",
};

const AddSubscriptionLogic = () => {
  const navigation = useNavigation<AddFlowNavigationProp<"AddForm">>();
  const route = useRoute<RouteProp<AddFlowStackList, "AddForm">>();
  const params = route.params ?? {};
  const { t } = useTranslation();
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates: liveRates } = useExchangeRate();
  const { displayCurrency } = useDisplayCurrency();

  // 개발 상태(screens/add-subscription/devSample.ts)로 열었는지. 이렇게 연 폼은 저장소·알림을 건드리지 않음
  const [devState] = useState(() => dev?.takeLaunchState() ?? null);
  const [initial] = useState(() => {
    const start = newSubscriptionForm(startOfDay(new Date()), params);
    if (!dev || !devState || devState === "form" || devState === "method") return start;
    const form = { ...start.form, ...dev.DEV_FORM_OVERRIDES };
    return {
      form: devState === "error" ? { ...form, serviceName: "" } : form,
      aiFilled: dev.DEV_AI_FILLED,
    };
  });
  const rates = (devState ? devRates() : null) ?? liveRates ?? FALLBACK_RATES;

  const [form, setForm] = useState<SubscriptionForm>(initial.form);
  const [aiFilled, setAiFilled] = useState<ReadonlySet<AiFilledField>>(
    () =>
      new Set(
        devState === "error"
          ? initial.aiFilled.filter((f) => f !== "serviceName")
          : initial.aiFilled,
      ),
  );
  const [dirty, setDirty] = useState<ReadonlySet<ErrorField>>(new Set());
  const [submitted, setSubmitted] = useState(devState === "error");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openMenu, setOpenMenu] = useState<AddMenuKey | null>(null);
  const [colorOpen, setColorOpen] = useState(false);
  const savingRef = useRef(false);

  const errors = validateForm(form);
  const shownErrors: FormErrors = Object.fromEntries(
    Object.entries(errors).filter(([field]) => submitted || dirty.has(field as ErrorField)),
  );

  const markEdited = useCallback((field: keyof SubscriptionForm) => {
    setTouched(true);
    if (field === "serviceName" || field === "price" || field === "paymentDate") {
      setDirty((prev) => new Set(prev).add(field));
    }
    const tag = PROVENANCE_OF[field];
    if (tag) {
      setAiFilled((prev) => {
        if (!prev.has(tag)) return prev;
        const next = new Set(prev);
        next.delete(tag);
        return next;
      });
    }
  }, []);

  const update = useCallback(
    <K extends keyof SubscriptionForm>(field: K, value: SubscriptionForm[K]) => {
      setForm((prev) => (prev[field] === value ? prev : { ...prev, [field]: value }));
      markEdited(field);
    },
    [markEdited],
  );

  const changeCurrency = (currency: string) => {
    if (currency === form.currency) return;
    // 원·엔으로 바꾸면 소수점 아래를 버리고, 달러·유로로 바꾸면 둘째 자리까지 채움
    const price = finishPriceInput(sanitizePriceInput(form.price, currency), currency);
    setForm({ ...form, currency, price });
    markEdited("currency");
  };

  // 아이콘 선택 화면에서 돌아오면 고른 아이콘을 폼에 반영하고 파라미터를 지움
  useEffect(() => {
    if (!params.selectedIconId) return;
    update("icon", params.selectedIconId);
    navigation.setParams({ selectedIconId: undefined });
  }, [params.selectedIconId, navigation, update]);

  // iOS 시트: 고친 내용이 있으면 밀어서 닫기를 막음 (시트는 부모 루트 스택의 화면)
  useEffect(() => {
    navigation.getParent()?.setOptions({ gestureEnabled: !touched });
  }, [navigation, touched]);

  // 개발 상태: 메뉴·색상 시트를 한 번 펼쳐 둠 (다시 그려지며 effect가 정리돼도 한 번은 열리도록 타이머를 지우지 않음)
  useEffect(() => {
    if (devState === "category") setTimeout(() => setOpenMenu("category"), 900);
    if (devState === "color") setTimeout(() => setColorOpen(true), 700);
  }, [devState]);

  const close = useCallback(() => {
    // 추가 흐름 스택의 첫 화면이므로 goBack은 루트 스택의 시트(전체 화면)를 닫음
    navigation.goBack();
  }, [navigation]);

  const finish = useCallback(
    (newSubscriptionId: string | null) => {
      // 홈 노선도가 방금 추가한 구독을 "새 정류장"으로 보여 줌 (홈을 떠나면 지움)
      if (newSubscriptionId) useAddCompletionStore.getState().markAdded(newSubscriptionId);
      showNotice(t("toast.subscriptionAdded"));
      // 시트·사진 촬영 화면을 모두 꺼내고 홈 탭을 엶
      navigation.popTo("MainTabs", { screen: "Home" });
    },
    [navigation, t],
  );

  const save = async () => {
    if (savingRef.current) return;
    if (hasErrors(errors)) {
      setSubmitted(true);
      setOpenMenu(null);
      return;
    }
    // 개발 상태로 연 폼은 실제로 저장하지 않음
    if (devState) {
      finish(null);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const result = await createSubscription(buildCreateInput(form));
      if (!result.success || !result.data) {
        Alert.alert(t("common.error"), t("addForm.saveError"));
        return;
      }
      // 알림이 꺼져 있으면 schedulePaymentNotification이 아무것도 하지 않음
      try {
        await schedulePaymentNotification(result.data);
      } catch (error) {
        console.error("결제 알림 예약 오류:", error);
      }
      loadSubscriptions();
      finish(result.data.id);
    } catch (error) {
      console.error("구독 추가 오류:", error);
      Alert.alert(t("common.error"), t("addForm.saveError"));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // 요금 아래 환산 힌트: 고른 통화가 표시 통화(설정 → 통화)와 다를 때만 "≈ ₩29,000"
  const price = parsePriceInput(form.price);
  const converted =
    form.currency !== displayCurrency && price != null && price > 0
      ? convertMoney(price, form.currency, displayCurrency, rates)
      : null;
  const convertedLabel =
    converted != null
      ? t("home.list.converted", { amount: formatMoney(converted, displayCurrency) })
      : undefined;

  return (
    <AddSubscriptionScreen
      form={form}
      errors={shownErrors}
      aiFilled={aiFilled}
      showAiBanner={params.fromAICapture === true}
      convertedLabel={convertedLabel}
      fxNote={fxNoteFor(form.currency, displayCurrency, rates, t)}
      saving={saving}
      openMenu={openMenu}
      onOpenMenuChange={setOpenMenu}
      onCancel={close}
      onSave={save}
      onChangeName={(text) => update("serviceName", text)}
      onChangeCategory={(value) => update("category", value)}
      onChangeCurrency={changeCurrency}
      onChangePrice={(text) => update("price", sanitizePriceInput(text, form.currency))}
      onBlurPrice={() =>
        setForm((prev) => ({ ...prev, price: finishPriceInput(prev.price, prev.currency) }))
      }
      onChangeCycle={(value) => update("billingCycle", value)}
      onChangeDay={(text) => update("paymentDate", sanitizeDayInput(text))}
      onChangeWeekday={(value) => update("paymentWeekday", value)}
      onChangePaymentMethod={(value) => update("paymentMethod", value)}
      onOpenIcon={() =>
        navigation.navigate("IconSelection", {
          selectedIconId: form.icon,
          serviceName: form.serviceName.trim() || undefined,
          color: form.color,
        })
      }
      colorPicker={{
        visible: colorOpen,
        open: () => setColorOpen(true),
        close: () => setColorOpen(false),
        onSelect: (color) => update("color", color),
      }}
    />
  );
};

export default AddSubscriptionLogic;
