import { useState } from "react";
import HomeScreen from "./home.screen";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";

const HomeLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const [showAddMethodSheet, setShowAddMethodSheet] = useState<boolean>(false);

  const changeShowAddMethodSheet = () => {
    setShowAddMethodSheet(false);
  };

  /**
   * 플로팅 액션 버튼(FAB) 클릭 핸들러
   * 구독 추가 방법을 선택하는 바텀 시트를 활성화합니다.
   */
  const handleFABPress = () => {
    setShowAddMethodSheet(true);
  };

  /**
   * [벌크 불러오기] 선택 핸들러
   * 개인정보 보호 안내 화면(PrivacyIntro)으로 이동합니다.
   */
  const handleSelectBulkImport = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("PrivacyIntro");
  };

  /**
   * [카메라 촬영] 선택 핸들러
   * OCR 인식을 위한 카메라 촬영 화면(CameraCapture)으로 이동합니다.
   */
  const handleSelectCamera = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("CameraCapture");
  };

  /**
   * [직접 입력] 선택 핸들러
   * 구독 정보를 수동으로 입력하는 화면(AddSubscription)으로 이동합니다.
   */
  const handleSelectManual = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("AddSubscription", {});
  };

  return (
    <HomeScreen
      handleFabPress={handleFABPress}
      handleSelectBulkImport={handleSelectBulkImport}
      handleSelectCamera={handleSelectCamera}
      handleSelectManual={handleSelectManual}
      showAddMethodSheet={showAddMethodSheet}
      changeShowAddMethodSheet={changeShowAddMethodSheet}
    />
  );
};

export default HomeLogic;
