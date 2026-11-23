import { ThemePreference } from "../context/ThemeProvider";

export interface SettingsScreenProps {
  nickname: string;
  tempNickname: string;
  modalVisible: boolean;
  /**
   * 모달 열기
   */
  handleOpenModal: () => void;
  /**
   * 모달 닫기
   */
  handleCloseModal: () => void;
  /**
   * 닉네임 저장
   */
  handleSaveNickname: () => Promise<void>;

  handleTempNickname: (text: string) => void;

  // AI 촬영 횟수 관련
  aiPhotoCount: number;
  aiPhotoMaxCount: number;
  isAdLoaded: boolean;
  isAdLoading: boolean;
  onWatchAd: () => void;
  canWatchAd: boolean;
  dailyAdCount: number;
  maxDailyAdCount: number;

  // 테마 관련
  themePreference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;

  // 광고 개인정보 보호 옵션 (EEA/영국, 미국 규제 주 사용자에게만 표시)
  showAdPrivacyOptions: boolean;
  onOpenAdPrivacyOptions: () => void;
}
