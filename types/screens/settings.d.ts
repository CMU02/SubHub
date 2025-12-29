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
  /**
   * 로그아웃 처리
   */
  handleLogout: () => void;
}
