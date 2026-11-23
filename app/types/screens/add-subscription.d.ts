import { Dispatch, SetStateAction } from "react";

export type AddSubscriptionState = {
  isLoading: boolean;
};

export type AddSubscriptionEditData = {
  serviceName: string;
  category: string;
  customCategory: string;
  price: string;
  currency: string;
  billingCycle: string;
  paymentMethod: string;
  billingDate: string;
  selectedColor: string;
  selectedIcon: string;
  customColorInput: string;
};

export type AddSubscriptionModalState = {
  showCurrencyModal: boolean;
  showCategoryModal: boolean;
  showBillingCycleModal: boolean;
  showPaymentMethodModal: boolean;
  showColorModal: boolean;
};

export type SelectOption = {
  value: string;
  label: string;
};

export interface AddSubscriptionScreenProps {
  // 상태 관리
  state: AddSubscriptionState;
  editData: AddSubscriptionEditData;
  modalState: AddSubscriptionModalState;

  // Route params
  hasOcrData: boolean;

  // Setters
  setEditData: Dispatch<SetStateAction<AddSubscriptionEditData>>;
  setModalState: Dispatch<SetStateAction<AddSubscriptionModalState>>;

  // 옵션 데이터
  currencies: SelectOption[];
  categories: SelectOption[];
  billingCycles: SelectOption[];
  paymentMethods: SelectOption[];

  // 라벨 헬퍼 함수
  getCurrencyLabel: () => string;
  getCategoryLabel: () => string;
  getBillingCycleLabel: () => string;
  getPaymentMethodLabel: () => string;

  // 이벤트 핸들러
  handleSave: () => Promise<void>;
  onNavigateToIconSelection: () => void;

  // 편집 데이터 업데이트 함수
  updateEditData: (field: keyof AddSubscriptionEditData, value: string) => void;
  updateModalState: (
    field: keyof AddSubscriptionModalState,
    value: boolean
  ) => void;
}
