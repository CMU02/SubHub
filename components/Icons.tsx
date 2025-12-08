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

// Music Note 아이콘 (음악 스트리밍)
export const MusicNoteIcon = ({ size = 24, color = "#1DB954" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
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
    id: "music",
    name: "Music",
    Icon: MusicNoteIcon,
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
