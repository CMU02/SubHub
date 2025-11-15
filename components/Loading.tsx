import { View, Text, Animated, Dimensions } from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { Colors } from "../types/Theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { memo, useEffect, useRef } from "react";
import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const Container = styled(View)<{ theme: Colors }>`
  flex: 1;
  background-color: ${(props) => props.theme.bg};
  align-items: center;
  justify-content: center;
`;

const BackgroundSvgContainer = styled(View)`
  position: absolute;
  width: 100%;
  height: 100%;
`;

const ContentWrapper = styled(View)`
  align-items: center;
  gap: 48px;
  z-index: 1;
`;

const LogoContainer = styled(View)`
  position: relative;
  align-items: center;
  justify-content: center;
`;

const LogoBackground = styled(Animated.View)<{ theme: Colors }>`
  width: 96px;
  height: 96px;
  border-radius: 24px;
  background-color: ${(props) => props.theme.primary}20;
  align-items: center;
  justify-content: center;
`;

const BrandContainer = styled(View)`
  align-items: center;
  gap: 8px;
`;

const BrandTitle = styled(Text)<{ theme: Colors }>`
  font-size: 38px;
  font-family: "Paperlogy-Bold";
  color: ${(props) => props.theme.text};
`;

const BrandSubtitle = styled(Text)<{ theme: Colors }>`
  font-size: 18px;
  color: ${(props) => props.theme.textSecondary};
  font-family: "Paperlogy-Medium";
`;

const LoadingDotsContainer = styled(View)`
  flex-direction: row;
  gap: 8px;
`;

const LoadingDot = styled(Animated.View)<{ theme: Colors }>`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background-color: ${(props) => props.theme.primary};
`;

const Loading = () => {
  const theme = useColors();
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const dot1Anim = useRef(new Animated.Value(0.3)).current;
  const dot2Anim = useRef(new Animated.Value(0.3)).current;
  const dot3Anim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    // Bounce animation for logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -20,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Pulse animation for dots
    const createDotAnimation = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );
    };

    Animated.parallel([
      createDotAnimation(dot1Anim, 0),
      createDotAnimation(dot2Anim, 200),
      createDotAnimation(dot3Anim, 400),
    ]).start();
  }, []);

  return (
    <Container theme={theme}>
      <BackgroundSvgContainer>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
          <Defs>
            <LinearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={theme.primary} stopOpacity="0.05" />
              <Stop
                offset="100%"
                stopColor={theme.primary}
                stopOpacity="0.15"
              />
            </LinearGradient>
          </Defs>

          {/* Top right decorative circle */}
          <Circle
            cx={SCREEN_WIDTH - 50}
            cy={100}
            r="120"
            fill="url(#grad1)"
            opacity="0.9"
          />

          {/* Bottom left decorative circle */}
          <Circle
            cx={50}
            cy={SCREEN_HEIGHT - 100}
            r="150"
            fill="url(#grad1)"
            opacity="0.9"
          />

          {/* Center background circle */}
          <Circle
            cx={SCREEN_WIDTH / 2}
            cy={SCREEN_HEIGHT / 2}
            r="200"
            fill={theme.primary}
            opacity="0.05"
          />

          {/* Decorative curved lines */}
          <Path
            d={`M 0 ${SCREEN_HEIGHT * 0.3} Q ${SCREEN_WIDTH * 0.5} ${
              SCREEN_HEIGHT * 0.25
            } ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.3}`}
            stroke={theme.primary}
            strokeWidth="2"
            fill="none"
            opacity="0.9"
          />

          <Path
            d={`M 0 ${SCREEN_HEIGHT * 0.7} Q ${SCREEN_WIDTH * 0.5} ${
              SCREEN_HEIGHT * 0.75
            } ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.7}`}
            stroke={theme.primary}
            strokeWidth="2"
            fill="none"
            opacity="0.9"
          />

          {/* Small accent circles */}
          <Circle
            cx={SCREEN_WIDTH * 0.2}
            cy={SCREEN_HEIGHT * 0.2}
            r="8"
            fill={theme.primary}
            opacity="0.15"
          />
          <Circle
            cx={SCREEN_WIDTH * 0.8}
            cy={SCREEN_HEIGHT * 0.8}
            r="12"
            fill={theme.primary}
            opacity="0.1"
          />
          <Circle
            cx={SCREEN_WIDTH * 0.15}
            cy={SCREEN_HEIGHT * 0.6}
            r="6"
            fill={theme.primary}
            opacity="0.2"
          />
          <Circle
            cx={SCREEN_WIDTH * 0.85}
            cy={SCREEN_HEIGHT * 0.4}
            r="10"
            fill={theme.primary}
            opacity="0.12"
          />
        </Svg>
      </BackgroundSvgContainer>

      <ContentWrapper>
        <LogoContainer>
          <LogoBackground
            theme={theme}
            style={{
              transform: [{ translateY: bounceAnim }],
            }}
          >
            <MaterialCommunityIcons
              name="wallet-outline"
              size={48}
              color={theme.primary}
            />
          </LogoBackground>
        </LogoContainer>

        <BrandContainer>
          <BrandTitle theme={theme}>SubHub</BrandTitle>
          <BrandSubtitle theme={theme}>구독 똑똑 매니저</BrandSubtitle>
        </BrandContainer>

        <LoadingDotsContainer>
          <LoadingDot theme={theme} style={{ opacity: dot1Anim }} />
          <LoadingDot theme={theme} style={{ opacity: dot2Anim }} />
          <LoadingDot theme={theme} style={{ opacity: dot3Anim }} />
        </LoadingDotsContainer>
      </ContentWrapper>
    </Container>
  );
};

export default memo(Loading);
