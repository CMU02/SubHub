import { Ionicons } from "@expo/vector-icons";
import { TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";

const TopControl = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
`;
const BottomControl = styled(View)`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 32px;
  background: rgba(0, 0, 0, 0.8);
`;
const ControlButton = styled(TouchableOpacity)`
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.5);
  align-items: center;
  justify-content: center;
`;
const CaptureArea = styled(View)`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  position: relative;
`;
const CaptureButton = styled(TouchableOpacity)`
  width: 80px;
  height: 80px;
  border-radius: 40px;
  background-color: white;
  border: 4px solid rgba(255, 255, 255, 0.3);
  align-items: center;
  justify-content: center;
`;
const CaptureButtonInner = styled(View)`
  width: 60px;
  height: 60px;
  border-radius: 30px;
  background-color: white;
`;
const GalleryButton = styled(TouchableOpacity)`
  position: absolute;
  right: 0;
  width: 52px;
  height: 52px;
  border-radius: 26px;
  background-color: rgba(0, 0, 0, 0.5);
  align-items: center;
  justify-content: center;
`;

interface CameraControlsProps {
  onBack: () => void;
  onToggleCamera: () => void;
  onCapture: () => void;
  onPickImage: () => void;
}

export default function CameraControl({
  onBack,
  onToggleCamera,
  onCapture,
  onPickImage,
}: CameraControlsProps) {
  const { top, bottom } = useSafeAreaInsets();

  return (
    <>
      <TopControl style={{ paddingTop: top }}>
        <ControlButton onPress={onBack}>
          <Ionicons name="close" size={24} color={"white"} />
        </ControlButton>
        <ControlButton onPress={onToggleCamera}>
          <Ionicons name="camera-reverse" size={24} color={"white"} />
        </ControlButton>
      </TopControl>

      <BottomControl style={{ paddingBottom: bottom }}>
        <CaptureArea>
          <CaptureButton onPress={onCapture}>
            <CaptureButtonInner />
          </CaptureButton>
          <GalleryButton onPress={onPickImage}>
            <Ionicons name="images-outline" size={28} color={"white"} />
          </GalleryButton>
        </CaptureArea>
      </BottomControl>
    </>
  );
}
