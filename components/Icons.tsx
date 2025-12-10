import Svg, { Path } from "react-native-svg";

interface IconProps {
  size?: number;
  color?: string;
}

// ============ 엔터테인먼트 & 여가 아이콘 ============

// Play/Film 아이콘 (OTT 서비스)
export const PlayIcon = ({ size = 24, color = "#E50914" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M8 5v14l11-7z" />
  </Svg>
);

// Netflix 아이콘
export const NetflixIcon = ({ size = 24, color = "#E50914" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="m5.398 0 8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398zm8.489 0v9.172l4.715 13.33V0h-4.715zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z"
    />
  </Svg>
);

// Apple 아이콘
export const AppleIcon = ({ size = 24, color = "#000000" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"
    />
  </Svg>
);

// Music Note 아이콘 (음악 스트리밍)
export const MusicNoteIcon = ({ size = 24, color = "#1DB954" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
    />
  </Svg>
);

// Spotify 아이콘
export const SpotifyIcon = ({ size = 24, color = "#1DB954" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"
    />
  </Svg>
);

// Gamepad 아이콘 (게임 서비스)
export const GamepadIcon = ({ size = 24, color = "#9B59B6" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M21.58 16.09l-1.09-7.66C20.21 6.46 18.52 5 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
    />
  </Svg>
);

// Book 아이콘 (전자책, 웹툰)
export const BookIcon = ({ size = 24, color = "#E67E22" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"
    />
  </Svg>
);

// ============ 생활 & 쇼핑 아이콘 ============

// Naver 아이콘
export const NaverIcon = ({ size = 24, color = "#03C75A" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M16.273 12.845L7.376 0H0v24h7.727V11.155L16.624 24H24V0h-7.727v12.845z"
    />
  </Svg>
);

// Shopping Cart 아이콘 (쇼핑 멤버십)
export const ShoppingCartIcon = ({
  size = 24,
  color = "#FF6B6B",
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"
    />
  </Svg>
);

// Coffee 아이콘 (커피, 음료 구독)
export const CoffeeIcon = ({ size = 24, color = "#8B4513" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.89 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM2 21h18v-2H2v2z"
    />
  </Svg>
);

// Car 아이콘 (차량, 운송 서비스)
export const CarIcon = ({ size = 24, color = "#3498DB" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"
    />
  </Svg>
);

// ============ 업무 & 디지털 아이콘 ============

// Cloud 아이콘 (클라우드 저장소)
export const CloudIcon = ({ size = 24, color = "#4285F4" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"
    />
  </Svg>
);

// Sparkles 아이콘 (AI 서비스)
export const SparklesIcon = ({ size = 24, color = "#10A37F" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M7 21h2v-2H7v2zm0-8h2v-2H7v2zm4 0h2v-2h-2v2zm0 8h2v-2h-2v2zm-8-4h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2v-2H3v2zm0-4h2V7H3v2zm8 8h2v-2h-2v2zm8-8h2V7h-2v2zm0 4h2v-2h-2v2zM7 9h2V7H7v2zm12 12h2v-2h-2v2zm-8-8h2v-2h-2v2zm0-8h2V3h-2v2zm8 4h2V7h-2v2zm0 8h2v-2h-2v2z"
    />
  </Svg>
);

// Gemini 아이콘 (Google AI)
export const GeminiIcon = ({ size = 24, color = "#8E75B2" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81"
    />
  </Svg>
);

// Perplexity 아이콘 (AI 검색)
export const PerplexityIcon = ({ size = 24, color = "#20808D" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.3591v6.2005h1.1554v-6.0469l6.9318 6.1807v-6.4879h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z"
    />
  </Svg>
);

// Shield 아이콘 (보안, VPN)
export const ShieldIcon = ({ size = 24, color = "#FF9800" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"
    />
  </Svg>
);

// Briefcase 아이콘 (업무용 생산성 툴)
export const BriefcaseIcon = ({ size = 24, color = "#34495E" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"
    />
  </Svg>
);

// Claude 아이콘 (Anthropic AI)
export const ClaudeIcon = ({ size = 24, color = "#D97706" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"
    />
  </Svg>
);

// ============ 금융 & 기타 아이콘 ============

// Credit Card 아이콘 (금융 서비스)
export const CreditCardIcon = ({ size = 24, color = "#2ECC71" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"
    />
  </Svg>
);

// 아이콘 타입 정의
export interface IconItem {
  id: string;
  name: string;
  Icon: React.FC<IconProps>;
  color: string;
  category: "entertainment" | "lifestyle" | "work" | "finance";
}

// 엔터테인먼트 & 여가 아이콘 목록
export const entertainmentIcons: IconItem[] = [
  {
    id: "play",
    name: "Play",
    Icon: PlayIcon,
    color: "#E50914",
    category: "entertainment",
  },
  {
    id: "netflix",
    name: "Netflix",
    Icon: NetflixIcon,
    color: "#E50914",
    category: "entertainment",
  },
  {
    id: "apple",
    name: "Apple",
    Icon: AppleIcon,
    color: "#000000",
    category: "entertainment",
  },
  {
    id: "music",
    name: "Music",
    Icon: MusicNoteIcon,
    color: "#1DB954",
    category: "entertainment",
  },
  {
    id: "spotify",
    name: "Spotify",
    Icon: SpotifyIcon,
    color: "#1DB954",
    category: "entertainment",
  },
  {
    id: "gamepad",
    name: "Gamepad",
    Icon: GamepadIcon,
    color: "#9B59B6",
    category: "entertainment",
  },
  {
    id: "book",
    name: "Book",
    Icon: BookIcon,
    color: "#E67E22",
    category: "entertainment",
  },
];

// 생활 & 쇼핑 아이콘 목록
export const lifestyleIcons: IconItem[] = [
  {
    id: "shopping",
    name: "Shopping",
    Icon: ShoppingCartIcon,
    color: "#FF6B6B",
    category: "lifestyle",
  },
  {
    id: "naver",
    name: "Naver",
    Icon: NaverIcon,
    color: "#03C75A",
    category: "lifestyle",
  },
  {
    id: "coffee",
    name: "Coffee",
    Icon: CoffeeIcon,
    color: "#8B4513",
    category: "lifestyle",
  },
  {
    id: "car",
    name: "Car",
    Icon: CarIcon,
    color: "#3498DB",
    category: "lifestyle",
  },
];

// 업무 & 디지털 아이콘 목록
export const workIcons: IconItem[] = [
  {
    id: "cloud",
    name: "Cloud",
    Icon: CloudIcon,
    color: "#4285F4",
    category: "work",
  },
  {
    id: "sparkles",
    name: "AI",
    Icon: SparklesIcon,
    color: "#10A37F",
    category: "work",
  },
  {
    id: "gemini",
    name: "Gemini",
    Icon: GeminiIcon,
    color: "#8E75B2",
    category: "work",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    Icon: PerplexityIcon,
    color: "#20808D",
    category: "work",
  },
  {
    id: "shield",
    name: "Shield",
    Icon: ShieldIcon,
    color: "#FF9800",
    category: "work",
  },
  {
    id: "briefcase",
    name: "Briefcase",
    Icon: BriefcaseIcon,
    color: "#34495E",
    category: "work",
  },
  {
    id: "claude",
    name: "Claude",
    Icon: ClaudeIcon,
    color: "#D97706",
    category: "work",
  },
];

// 금융 & 기타 아이콘 목록
export const financeIcons: IconItem[] = [
  {
    id: "creditcard",
    name: "Credit Card",
    Icon: CreditCardIcon,
    color: "#2ECC71",
    category: "finance",
  },
];

// 전체 아이콘 목록
export const allIcons: IconItem[] = [
  ...entertainmentIcons,
  ...lifestyleIcons,
  ...workIcons,
  ...financeIcons,
];

// 아이콘 ID로 아이콘 가져오기
export const getIconById = (id: string): IconItem | undefined => {
  return allIcons.find((icon) => icon.id === id);
};

// 하위 호환성을 위한 별칭
export const getBrandIconById = getIconById;
