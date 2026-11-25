// 묶음 목록 (DESIGN.md "List Group"): surface 채움, panel 모서리, 화면 끝에서 16 안쪽.
// 구분선은 아이콘 타일 뒤(왼쪽 64)부터 시작하고 마지막 행 아래에는 없음.
// 타일 없는 정보 행(상세 화면)은 separatorInset="text": iOS는 글자 시작(16)부터, Android M3 목록은 카드 끝까지
// 설정 목록은 separatorInset="inset": 두 플랫폼 모두 왼쪽 16부터 (Figma settings)
import { Children, Fragment, type ReactNode } from "react";
import { View } from "react-native";

interface ListGroupProps {
  children: ReactNode;
  className?: string;
  separatorInset?: "tile" | "text" | "inset";
}

const SEPARATOR = {
  tile: "h-px ml-16 bg-separator",
  text: "h-px ios:ml-4 bg-separator",
  inset: "h-px ml-4 bg-separator",
} as const;

export default function ListGroup({
  children,
  className = "",
  separatorInset = "tile",
}: ListGroupProps) {
  const items = Children.toArray(children);
  return (
    <View className={`mx-4 rounded-panel bg-surface overflow-hidden ${className}`}>
      {items.map((child, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: children 순서대로 그리는 고정 행
        <Fragment key={i}>
          {child}
          {i < items.length - 1 ? <View className={SEPARATOR[separatorInset]} /> : null}
        </Fragment>
      ))}
    </View>
  );
}
