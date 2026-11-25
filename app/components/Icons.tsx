import {
  Book,
  Bot,
  Brain,
  Briefcase,
  Car,
  Cloud,
  Coffee,
  CreditCard,
  Gamepad2,
  Headphones,
  MessageCircle,
  Music,
  Play,
  Search,
  Shield,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tv,
} from "lucide-react-native";

interface IconProps {
  size?: number;
  color?: string;
}

// ============ 엔터테인먼트 & 여가 아이콘 ============

// Play/Film 아이콘 (OTT 서비스)
export const PlayIcon = ({ size = 24, color = "#E50914" }: IconProps) => (
  <Play size={size} color={color} />
);

// TV 아이콘 (OTT 서비스 대체)
export const TvIcon = ({ size = 24, color = "#E50914" }: IconProps) => (
  <Tv size={size} color={color} />
);

// Device 아이콘 (디바이스 서비스 대체)
export const DeviceIcon = ({ size = 24, color = "#000000" }: IconProps) => (
  <Smartphone size={size} color={color} />
);

// Music Note 아이콘 (음악 스트리밍)
export const MusicNoteIcon = ({ size = 24, color = "#1DB954" }: IconProps) => (
  <Music size={size} color={color} />
);

// Headphones 아이콘 (음악 스트리밍 대체)
export const HeadphonesIcon = ({ size = 24, color = "#1DB954" }: IconProps) => (
  <Headphones size={size} color={color} />
);

// Gamepad 아이콘 (게임 서비스)
export const GamepadIcon = ({ size = 24, color = "#9B59B6" }: IconProps) => (
  <Gamepad2 size={size} color={color} />
);

// Book 아이콘 (전자책, 웹툰)
export const BookIcon = ({ size = 24, color = "#E67E22" }: IconProps) => (
  <Book size={size} color={color} />
);

// ============ 생활 & 쇼핑 아이콘 ============

// Search 아이콘 (검색 서비스 대체)
export const SearchIcon = ({ size = 24, color = "#03C75A" }: IconProps) => (
  <Search size={size} color={color} />
);

// Shopping Cart 아이콘 (쇼핑 멤버십)
export const ShoppingCartIcon = ({ size = 24, color = "#FF6B6B" }: IconProps) => (
  <ShoppingCart size={size} color={color} />
);

// Coffee 아이콘 (커피, 음료 구독)
export const CoffeeIcon = ({ size = 24, color = "#8B4513" }: IconProps) => (
  <Coffee size={size} color={color} />
);

// Car 아이콘 (차량, 운송 서비스)
export const CarIcon = ({ size = 24, color = "#3498DB" }: IconProps) => (
  <Car size={size} color={color} />
);

// ============ 업무 & 디지털 아이콘 ============

// Cloud 아이콘 (클라우드 저장소)
export const CloudIcon = ({ size = 24, color = "#4285F4" }: IconProps) => (
  <Cloud size={size} color={color} />
);

// Sparkles 아이콘 (AI 서비스)
export const SparklesIcon = ({ size = 24, color = "#10A37F" }: IconProps) => (
  <Sparkles size={size} color={color} />
);

// Robot 아이콘 (AI 서비스 대체)
export const RobotIcon = ({ size = 24, color = "#8E75B2" }: IconProps) => (
  <Bot size={size} color={color} />
);

// Brain 아이콘 (AI 검색 대체)
export const BrainIcon = ({ size = 24, color = "#20808D" }: IconProps) => (
  <Brain size={size} color={color} />
);

// Shield 아이콘 (보안, VPN)
export const ShieldIcon = ({ size = 24, color = "#FF9800" }: IconProps) => (
  <Shield size={size} color={color} />
);

// Briefcase 아이콘 (업무용 생산성 툴)
export const BriefcaseIcon = ({ size = 24, color = "#34495E" }: IconProps) => (
  <Briefcase size={size} color={color} />
);

// Chat 아이콘 (AI 채팅 대체)
export const ChatIcon = ({ size = 24, color = "#D97706" }: IconProps) => (
  <MessageCircle size={size} color={color} />
);

// ============ 금융 & 기타 아이콘 ============

// Credit Card 아이콘 (금융 서비스)
export const CreditCardIcon = ({ size = 24, color = "#2ECC71" }: IconProps) => (
  <CreditCard size={size} color={color} />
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
    id: "tv",
    name: "TV",
    Icon: TvIcon,
    color: "#E50914",
    category: "entertainment",
  },
  {
    id: "device",
    name: "Device",
    Icon: DeviceIcon,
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
    id: "headphones",
    name: "Headphones",
    Icon: HeadphonesIcon,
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
    id: "search",
    name: "Search",
    Icon: SearchIcon,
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
    id: "robot",
    name: "Robot",
    Icon: RobotIcon,
    color: "#8E75B2",
    category: "work",
  },
  {
    id: "brain",
    name: "Brain",
    Icon: BrainIcon,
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
    id: "chat",
    name: "Chat",
    Icon: ChatIcon,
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
