import { View, TouchableOpacity, Dimensions } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  FadeIn,
} from "react-native-reanimated";
import { useEffect } from "react";
import { _spacing, clampedSize } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _fabSize = clampedSize(WIDTH * 0.16, 56, 72); // 64px → 반응형 (최소 56px, 최대 72px)
const _fabRight = _spacing * 1.67; // 20px → 반응형

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const FABContainer = styled(View)`
  position: absolute;
  right: ${_fabRight}px;
  bottom: 20px;
`;

const FAB = styled(AnimatedTouchable)`
  width: ${_fabSize}px;
  height: ${_fabSize}px;
  border-radius: ${_fabSize / 2}px;
  background-color: #007aff;
  justify-content: center;
  align-items: center;
`;

// 펄스 효과를 위한 배경 원
const PulseCircle = styled(Animated.View)`
  position: absolute;
  width: ${_fabSize}px;
  height: ${_fabSize}px;
  border-radius: ${_fabSize / 2}px;
  background-color: #007aff;
`;

interface FloatingActionButtonProps {
  onPress: () => void;
  bottom: number;
}

export default function FloatingActionButton({
  onPress,
  bottom,
}: FloatingActionButtonProps) {
  // 터치 스케일 애니메이션
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  // 펄스 애니메이션
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.4);

  useEffect(() => {
    // 펄스 애니메이션 (반복)
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 0 }),
        withTiming(1.4, { duration: 1200, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );

    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 0 }),
        withTiming(0, { duration: 1200, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotation.value}deg` }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 400 });
    rotation.value = withSpring(-15, { damping: 10, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    rotation.value = withSpring(0, { damping: 10, stiffness: 300 });
  };

  return (
    <FABContainer style={{ bottom }}>
      <PulseCircle style={pulseStyle} />
      <Animated.View entering={FadeIn.delay(300).duration(400).springify()}>
        <FAB
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          style={[
            animatedStyle,
            {
              shadowColor: "#007AFF",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 8,
            },
          ]}
        >
          <Ionicons name="add" size={28} color="white" />
        </FAB>
      </Animated.View>
    </FABContainer>
  );
}
