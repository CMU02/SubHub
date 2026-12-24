// 구독 종류를 나타내는 선 아이콘. 브랜드 로고는 쓰지 않음
import {
  Cloud,
  Film,
  type LucideIcon,
  MessageCircle,
  Monitor,
  Music,
  Package,
  Play,
  ShoppingBag,
  Star,
  Store,
  Tv,
} from "lucide-react";
import type { ServiceIcon } from "@/content/services";

const ICONS: Record<ServiceIcon, LucideIcon> = {
  bag: ShoppingBag,
  box: Package,
  chat: MessageCircle,
  cloud: Cloud,
  film: Film,
  monitor: Monitor,
  music: Music,
  play: Play,
  star: Star,
  store: Store,
  tv: Tv,
};

export function ServiceGlyph({ icon, className }: { icon: ServiceIcon; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon aria-hidden className={className} />;
}
