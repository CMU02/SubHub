import { Dispatch, SetStateAction } from "react";
import { Subscription } from "../Subscription";

export type InputBorderColor = "#007AFF" | "#2C2C2E" | "#F5F5F5";
export type ShadowStyle = {
  shadowColor: string;
  shadowOffset: {
    width: number;
    height: number;
  };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

export type DefaultState = {
  originalSubscription: Subscription | null;
  isEditMode: boolean;
  isLoading: boolean;
  isSaving: boolean;
};
export type EditingData = {
  serviceName: string;
  category: string;
  customCategory: string;
  price: string;
  currency: string;
  billingCycle: string;
  paymentDate: string;
  paymentMethod: string;
  selectedColor: string;
  selectedIcon: string;
  customColorInput: string;
};
export type ModalState = {
  showCategoryModal: boolean;
  showCurrencyModal: boolean;
  showBillingCycleModal: boolean;
  showPaymentMethodModal: boolean;
  showColorModal: boolean;
};

export interface SubDetailScreenProps {
  state: DefaultState;
  editData: EditingData;
  modalState: ModalState;

  loadError: string | null;
  focusedField: string;

  // Setters
  setEditData: Dispatch<SetStateAction<EditingData>>;
  setModalState: Dispatch<SetStateAction<ModalState>>;
  setFocusedField: Dispatch<SetStateAction<string>>;

  getShadowStyle: () => ShadowStyle;
  getInputBorderColor: (fieldName: string) => InputBorderColor;
  loadSubscription: () => Promise<void>;

  getCategoryLabel: (categoryValue: string) => string;
  getCurrencyLabel: (currencyValue: string) => string;
  getCycleLabel: (cycleValue: string) => string;
  getPaymentMethodLable: (methodValue: string) => string;

  formatPrice: (priceValue: number) => string;
  handlePriceChange: (text: string) => void;

  enterEditMode: () => void;
  validateForm: () => boolean;
  handleSave: () => Promise<void>;

  proceedWithSave: () => Promise<void>;
  handleCancel: () => void;
  onNavigateToIconSelection: () => void;
}
