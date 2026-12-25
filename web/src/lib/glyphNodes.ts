// 공유 이미지에 그릴 아이콘의 선 정보. 이미지 렌더러(satori)는 lucide-react 컴포넌트를 그리지 못해 도형만 꺼내 씀.
// __iconData는 lucide-react의 내부 이름이라, 없어지면 빌드에서 바로 알 수 있게 오류를 냄

import * as cloud from "lucide-react/icons/cloud";
import * as music from "lucide-react/icons/eighth-notes";
import * as film from "lucide-react/icons/film";
import * as chat from "lucide-react/icons/message-circle";
import * as monitor from "lucide-react/icons/monitor";
import * as box from "lucide-react/icons/package";
import * as play from "lucide-react/icons/play";
import * as bag from "lucide-react/icons/shopping-bag";
import * as star from "lucide-react/icons/star";
import * as store from "lucide-react/icons/store";
import * as tv from "lucide-react/icons/tv";
import type { SVGProps } from "react";
import type { ServiceIcon } from "@/content/services";

type GlyphNode = [tag: string, attributes: SVGProps<SVGElement> & { key: string }];

/** lib/icons.tsx의 ICONS와 같은 아이콘. Music은 eighth-notes의 다른 이름 */
const MODULES: Record<ServiceIcon, object> = {
  bag,
  box,
  chat,
  cloud,
  film,
  monitor,
  music,
  play,
  star,
  store,
  tv,
};

export const glyphNodes = (icon: ServiceIcon): GlyphNode[] => {
  const { __iconData } = MODULES[icon] as { __iconData?: { node: GlyphNode[] } };
  if (!__iconData) throw new Error(`lucide-react에서 "${icon}" 아이콘의 선 정보를 찾지 못했어요`);
  return __iconData.node;
};
