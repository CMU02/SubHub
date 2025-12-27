export interface HomeScreenProps {
  showAddMethodSheet: boolean;

  handleFabPress: () => void;
  handleSelectCamera: () => void;
  handleSelectManual: () => void;

  changeShowAddMethodSheet: () => void;
}
