// 구독 색 아이콘 타일. 밝은 색 위에는 짙은 아이콘 (DESIGN.md의 icon-tile)
import { boardColor } from "@subhub/shared";
import type { ServiceIcon } from "@/content/services";
import { ServiceGlyph } from "@/lib/icons";

export default function ServiceTile({
  color,
  icon,
  className = "",
}: {
  color: string;
  icon: ServiceIcon;
  className?: string;
}) {
  const dark = boardColor(color).text === "dark";
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-tile ${dark ? "text-on-brand" : "text-white"} ${className}`}
      style={{ backgroundColor: color }}
    >
      <ServiceGlyph icon={icon} className="size-1/2" />
    </span>
  );
}
