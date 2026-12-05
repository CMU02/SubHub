// 인기 서비스 목록 로직: 목록 받아오기(저장본 먼저), 검색어, 분류별 행 만들기, 직접 입력·닫기
// - 이름은 기기 언어, "…부터" 가격은 설정의 표시 통화 기준 (없으면 KRW → USD → JPY)
// - 행의 색·아이콘은 저장될 값과 같게 맞춤 (모르는 색·아이콘은 기본값)
// - 검색어와 고른 서비스는 서버로 보내지 않음 (목록 요청은 매개변수 없는 GET 하나)

import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { getIconById } from "../../components/Icons";
import { formatMoney } from "../../domain/money";
import {
  filterPresets,
  fromPrice,
  groupByCategory,
  presetColor,
  presetIcon,
  presetName,
} from "../../domain/presets";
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
  const [query, setQuery] = useState("");
  // 누른 서비스. 확인 시트(요금제·결제일)가 이 값을 읽음
  // biome-ignore lint/correctness/noUnusedVariables: 확인 시트를 붙이면 읽음 (그때 이 줄을 지움)
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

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

  const handlePressService = (id: string) => {
    setSelectedServiceId(id);
  };

  return (
    <PresetListScreen
      status={status}
      groups={groups}
      query={query}
      onChangeQuery={setQuery}
      onPressService={handlePressService}
      onPressManual={() => navigation.navigate("AddForm", {})}
      onRetry={retry}
      // 추가 흐름 전체(루트 스택의 시트·전체 화면)를 닫음
      onClose={() => navigation.getParent()?.goBack()}
    />
  );
};

export default PresetListLogic;
