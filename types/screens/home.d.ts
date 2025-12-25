export interface HomeScreenProps {
  showAddMethodSheet: boolean;

  handleFabPress: () => void;
  handleSelectBulkImport: () => void;
  handleSelectCamera: () => void;
  handleSelectManual: () => void;

  changeShowAddMethodSheet: () => void;
}
