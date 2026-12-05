// 인기 서비스 목록 로직: 목록 받아오기(저장본 먼저), 검색어, 분류별 행 만들기, 직접 입력·닫기, 확인 시트
// - 이름은 기기 언어, "…부터" 가격은 설정의 표시 통화 기준 (없으면 KRW → USD → JPY)
// - 행의 색·아이콘은 저장될 값과 같게 맞춤 (모르는 색·아이콘은 기본값)
// - 검색어와 고른 서비스는 서버로 보내지 않음 (목록 요청은 매개변수 없는 GET 하나)
// - 서비스를 누르면 확인 시트(요금제·매월 결제일)가 열림
//   [추가하기]: 검사 → 저장(hooks/useCreateSubscription, 추가 폼과 같은 경로) → 시트가 내려간 뒤 홈으로
//   [더 고치기]: 시트가 내려간 뒤 같은 값을 채운 추가 폼으로
//   iOS는 RN Modal이 내려가는 중에 화면을 옮기면 무시되므로, 할 일을 pending에 두고 시트의 onClosed에서 실행함

import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { PresetService } from "@subhub/shared";
import { useCallback, useMemo, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { getIconById } from "../../components/Icons";
import { formatMoney } from "../../domain/money";
import {
  defaultPlan,
  filterPresets,
  fromPrice,
  groupByCategory,
  presetColor,
  presetEditDayError,
  presetEditParams,
  presetIcon,
  presetListStatus,
  presetName,
  presetPlanRows,
  presetToForm,
} from "../../domain/presets";
import {
  buildCreateInput,
  hasErrors,
  type SubscriptionForm,
  sanitizeDayInput,
  validateForm,
} from "../../domain/subscriptionForm";
import { useCreateSubscription } from "../../hooks/useCreateSubscription";
import { usePresetCatalog } from "../../hooks/usePresetCatalog";
import { useTranslation } from "../../hooks/useTranslation";
import type { AddFlowNavigationProp } from "../../navigations/types";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { categoryLabel } from "../../utils/subscriptionLabels";
import PresetListScreen, { type PresetGroupModel } from "./presetList.screen";

const isKnownIcon = (id: string): boolean => getIconById(id) !== undefined;

const PresetListLogic = () => {
  const navigation = useNavigation<AddFlowNavigationProp<"PresetList">>();
  const { t, locale } = useTranslation();
  const { displayCurrency } = useDisplayCurrency();
  const { status, catalog, retry } = usePresetCatalog();
  const { create, saving, finish } = useCreateSubscription();
  const [query, setQuery] = useState("");

  // ---------- 확인 시트 ----------
  // 누른 서비스·요금제·결제일. 시트가 내려가는 동안 내용이 비지 않도록 닫아도 그대로 두고, 다음에 열 때 바꿈
  // 서비스는 누른 때의 값을 그대로 들고 있음: 저장본을 보여 주는 중(refreshing)에 새 목록이 와서
  // 그 서비스가 빠지거나 요금제가 바뀌어도, 열린 시트의 내용과 [추가하기]·[더 고치기]는 그대로 동작함
  const [selectedService, setSelectedService] = useState<PresetService | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [day, setDay] = useState("");
  const [sheetVisible, setSheetVisible] = useState(false);
  // [추가하기]를 누른 뒤에만 결제일 오류를 보여 줌
  const [submitted, setSubmitted] = useState(false);
  // 저장 중이거나, 저장을 마치고(또는 [더 고치기]로) 시트가 내려가는 중. 시트가 다 내려갈 때까지 버튼·닫기를 막음
  // useCreateSubscription의 saving은 저장이 끝나면 바로 풀리므로, 그 사이에 두 번 눌러도 하나만 생기게 따로 둠
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  // 시트가 다 내려간 뒤 할 일 (홈으로 / 추가 폼으로)
  const pendingRef = useRef<(() => void) | null>(null);
  // 바깥·닫기·끌어 내리기로 닫는 중. Modal이 내려가는 동안(약 220ms)에도 버튼이 눌리므로,
  // 그 사이 [추가하기]·[더 고치기]·요금제 고르기를 무시함 (저장이 onClosed보다 늦게 끝나면 홈으로 갈 때를 놓침).
  // busy와 달리 버튼을 흐리게 하지 않음 (보통 닫기 때마다 버튼이 깜빡이지 않게)
  const closingRef = useRef(false);

  const setBusyState = (value: boolean) => {
    busyRef.current = value;
    setBusy(value);
  };

  // 폼은 고친 내용이 있으면 시트의 밀어서 닫기를 막고(gestureEnabled: false) 되돌려 놓지 않음.
  // 폼에서 [취소]로 이 목록에 돌아오면 다시 밀어서 닫을 수 있게 함
  useFocusEffect(
    useCallback(() => {
      navigation.getParent()?.setOptions({ gestureEnabled: true });
    }, [navigation]),
  );

  const groups = useMemo<PresetGroupModel[]>(
    () =>
      groupByCategory(filterPresets(catalog?.services ?? [], query)).map((group) => ({
        category: group.category,
        label: categoryLabel(group.category, t),
        rows: group.services.map((service) => {
          const price = fromPrice(service, displayCurrency);
          return {
            id: service.id,
            name: presetName(service.names, locale),
            color: presetColor(service.color),
            icon: presetIcon(service.icon, isKnownIcon),
            planCountLabel: t("presetList.planCount", { count: String(service.plans.length) }),
            fromPriceLabel: price
              ? t("presetList.fromPrice", { price: formatMoney(price.amount, price.currency) })
              : null,
          };
        }),
      })),
    [catalog, query, displayCurrency, locale, t],
  );

  const selectedPlan = selectedService
    ? (selectedService.plans.find((p) => p.id === selectedPlanId) ??
      defaultPlan(selectedService, displayCurrency))
    : null;
  const planRows = useMemo(
    () =>
      selectedService ? presetPlanRows(selectedService, { locale, display: displayCurrency }) : [],
    [selectedService, locale, displayCurrency],
  );

  /** 고른 서비스·요금제·결제일로 만든 폼 값 ([추가하기]·[더 고치기] 공용) */
  const confirmForm = (): SubscriptionForm | null => {
    if (!selectedService || !selectedPlan) return null;
    const form = presetToForm(selectedService, selectedPlan, {
      locale,
      display: displayCurrency,
      today: new Date(),
      isKnownIcon,
    });
    return { ...form, paymentDate: day };
  };

  const submittedForm = submitted ? confirmForm() : null;
  const dayErrorCode = submittedForm ? validateForm(submittedForm).paymentDate : undefined;

  const handlePressService = (id: string) => {
    const service = catalog?.services.find((s) => s.id === id);
    if (!service || busyRef.current) return;
    // 검색 칸의 키보드가 떠 있으면 내림 (시트가 검색 키보드 위로 올라가지 않게)
    Keyboard.dismiss();
    // 지난 시트의 할 일이 남아 있어도 새 시트를 닫을 때 실행되지 않게 비움
    pendingRef.current = null;
    closingRef.current = false;
    setSelectedService(service);
    setSelectedPlanId(defaultPlan(service, displayCurrency).id);
    setDay(String(new Date().getDate()));
    setSubmitted(false);
    setSheetVisible(true);
  };

  /** 시트를 닫고, 다 내려간 뒤 next를 실행 */
  const closeSheetThen = (next: () => void) => {
    pendingRef.current = next;
    setSheetVisible(false);
  };

  const handleEdit = () => {
    if (busyRef.current || closingRef.current) return;
    const form = confirmForm();
    if (!form) return;
    // 범위 밖 결제일(0, 32)은 폼이 오늘 날짜로 조용히 바꾸므로 시트에서 [추가하기]와 같은 오류를 보여 주고 멈춤.
    // 빈 칸은 그대로 넘김 (폼이 오늘로 채움)
    if (presetEditDayError(form)) {
      setSubmitted(true);
      return;
    }
    setBusyState(true);
    closeSheetThen(() =>
      navigation.navigate("AddForm", { ...presetEditParams(form), fromPreset: true }),
    );
  };

  const handleAdd = async () => {
    if (busyRef.current || closingRef.current) return;
    const form = confirmForm();
    if (!form) return;
    const errors = validateForm(form);
    if (hasErrors(errors)) {
      setSubmitted(true);
      // 이름·요금은 목록 값이라 보통 통과함. 그래도 막히면 직접 고칠 수 있게 폼으로 보냄
      if (!errors.paymentDate) handleEdit();
      return;
    }
    setBusyState(true);
    const id = await create(buildCreateInput(form));
    if (id === null) {
      // 저장 실패 (오류 알림은 useCreateSubscription이 띄움). 시트는 그대로 두고 다시 누를 수 있게 함
      setBusyState(false);
      return;
    }
    closeSheetThen(() => finish(id));
  };

  // 바깥을 누르거나 끌어 내려(Android 뒤로 키 포함) 닫음.
  // 저장 중에는 닫지 않음 (먼저 닫히면 저장이 끝난 뒤 홈으로 갈 때를 놓침)
  const handleCloseSheet = () => {
    if (busyRef.current) return;
    closingRef.current = true;
    setSheetVisible(false);
  };

  const handleSheetClosed = () => {
    const next = pendingRef.current;
    pendingRef.current = null;
    closingRef.current = false;
    setBusyState(false);
    setSubmitted(false);
    next?.();
  };

  return (
    <PresetListScreen
      // 받은 목록이 비었으면 검색 결과 없음이 아니라 불러오지 못함으로 보여 줌
      status={presetListStatus(status, catalog?.services.length ?? 0)}
      groups={groups}
      query={query}
      onChangeQuery={setQuery}
      onPressService={handlePressService}
      onPressManual={() => navigation.navigate("AddForm", {})}
      onRetry={retry}
      // 추가 흐름 전체(루트 스택의 시트·전체 화면)를 닫음
      onClose={() => navigation.getParent()?.goBack()}
      confirmSheet={{
        visible: sheetVisible,
        title: selectedService ? presetName(selectedService.names, locale) : "",
        plans: planRows,
        selectedPlanId: selectedPlan?.id ?? "",
        onSelectPlan: (id) => {
          if (!busyRef.current && !closingRef.current) setSelectedPlanId(id);
        },
        day,
        onChangeDay: (text) => setDay(sanitizeDayInput(text)),
        dayError: dayErrorCode ? t(`detail.errors.${dayErrorCode}`) : undefined,
        saving: saving || busy,
        onAdd: handleAdd,
        onEdit: handleEdit,
        onClose: handleCloseSheet,
        onClosed: handleSheetClosed,
      }}
    />
  );
};

export default PresetListLogic;
