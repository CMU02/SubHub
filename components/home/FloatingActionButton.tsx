import { View, TouchableOpacity } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";

const FABContainer = styled(View)`
  position: absolute;
  right: 20px;
  bottom: 20px;
`;

const FAB = styled(TouchableOpacity)`
  width: 64px;
  height: 64px;
  border-radius: 32px;
  background-color: #007aff;
  justify-content: center;
  align-items: center;
`;

interface FloatingActionButtonProps {
  onPress: () => void;
  bottom: number;
}

export default function FloatingActionButton({
  onPress,
  bottom,
}: FloatingActionButtonProps) {
  return (
    <FABContainer style={{ bottom }}>
      <FAB
        onPress={onPress}
        activeOpacity={0.8}
        style={{
          shadowColor: "#007AFF",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <Ionicons name="add" size={28} color="white" />
      </FAB>
    </FABContainer>
  );
}
