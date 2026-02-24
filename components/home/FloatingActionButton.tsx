import {
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import styled from "styled-components";
import { Plus } from "lucide-react-native";
import { useEffect, useRef } from "react";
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
  // 터치 스케일/회전 애니메이션
  const scale = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;

  // 펄스 애니메이션
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.4)).current;

  // 진입 페이드 애니메이션
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 진입 애니메이션
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      delay: 300,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();

    // 펄스 애니메이션 (반복)
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1.4,
            duration: 1200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0.4,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 1200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ).start();
  }, []);

  const rotateInterpolate = rotation.interpolate({
    inputRange: [-15, 0],
    outputRange: ["-15deg", "0deg"],
  });

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.9,
        damping: 15,
        stiffness: 400,
        useNativeDriver: true,
      }),
      Animated.spring(rotation, {
        toValue: -15,
        damping: 10,
        stiffness: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        damping: 15,
        stiffness: 400,
        useNativeDriver: true,
      }),
      Animated.spring(rotation, {
        toValue: 0,
        damping: 10,
        stiffness: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <FABContainer style={{ bottom }}>
      <PulseCircle
        style={{
          transform: [{ scale: pulseScale }],
          opacity: pulseOpacity,
        }}
      />
      <Animated.View
        style={{ opacity: fadeAnim, transform: [{ scale: fadeAnim }] }}
      >
        <FAB
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          style={[
            {
              transform: [{ scale }, { rotate: rotateInterpolate }],
              shadowColor: "#007AFF",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 8,
            },
          ]}
        >
          <Plus size={28} color="white" />
        </FAB>
      </Animated.View>
    </FABContainer>
  );
}
