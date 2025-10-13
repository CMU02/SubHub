import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import PermissionScreen from "../components/camera-capture/PermissionScreen";
import styled from "styled-components";
import { View } from "react-native";
import CameraControl from "../components/camera-capture/CameraControl";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import * as ImagePicker from "expo-image-picker";

const Container = styled(View)`
  flex: 1;
`;
const CameraContainer = styled(View)`
  flex: 1;
`;
const Camera = styled(CameraView)`
  flex: 1;
`;
const Overlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

/**
 * 카메라를 사용한 사진 촬영하기
 * OCR 처리를 위한 청구서/영수증 촬영 기능 제공
 */
export default function CameraCapture() {
  const cameraRef = useRef<CameraView>(null);
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();

  /**
   * 뒤로가기
   */
  const handleBack = () => {
    navigation.goBack();
  };

  /**
   * 전면/후면 카메라 전환
   */
  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  /**
   * 사진 촬영
   */
  const handleTakePicture = () => {
    console.log("사진촬영");
  };

  /**
   * 갤러리에서 이미지 선택
   */
  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
    });

    if (!result.canceled) {
      console.log("선택한 이미지:", result.assets[0].uri);
      // TODO: OCR 처리 로직 추가
    }
  };

  // 권한 로딩 중
  if (!permission) {
    return <PermissionScreen type="loading" />;
  }

  // 권한 거부됨
  if (!permission.granted) {
    return (
      <PermissionScreen type="denied" onRequestPermission={requestPermission} />
    );
  }

  return (
    <Container>
      <CameraContainer>
        <Camera ref={cameraRef} facing={facing} />
        <Overlay>
          <CameraControl
            onToggleCamera={toggleCameraFacing}
            onBack={handleBack}
            onCapture={handleTakePicture}
            onPickImage={handlePickImage}
          />
        </Overlay>
      </CameraContainer>
    </Container>
  );
}
