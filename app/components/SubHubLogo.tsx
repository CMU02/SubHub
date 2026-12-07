// SubHub 로고 (브랜드 자산, PRODUCT.md Brand Commitments). 색을 주지 않으면 민트(brand)
import type React from "react";
import Svg, { Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";

interface SublyLogoProps {
  size?: number;
  color?: string;
}

const SubHubLogo: React.FC<SublyLogoProps> = ({ size = 48, color }) => {
  const brand = useCSSVariable("--color-brand");
  const fillColor = color || (brand == null ? "#1FD1A7" : String(brand));

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"
        stroke={fillColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"
        stroke={fillColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
};

export default SubHubLogo;
