export interface HomeScreenProps {
  showAddMethodSheet: boolean;

  handleFabPress: () => void;
  handleSelectCamera: () => void;
  handleSelectManual: () => void;

  changeShowAddMethodSheet: () => void;

  // AI 사진 촬영 관련
  aiPhotoCount: number;
  aiPhotoMaxCount: number;
  showLimitModal: boolean;
  onCloseLimitModal: () => void;
  onWatchAd: () => void;
  onModalManualInput: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  dailyAdCount: number;
  maxDailyAdCount: number;
}
