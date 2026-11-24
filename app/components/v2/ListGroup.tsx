// 묶음 목록 (DESIGN.md "List Group"): surface 채움, panel 모서리, 화면 끝에서 16 안쪽.
// 구분선은 아이콘 타일 뒤(왼쪽 64)부터 시작하고 마지막 행 아래에는 없음
import { Children, Fragment, type ReactNode } from "react";
import { View } from "react-native";

interface ListGroupProps {
  children: ReactNode;
  className?: string;
}

export default function ListGroup({ children, className = "" }: ListGroupProps) {
  const items = Children.toArray(children);
  return (
    <View className={`mx-4 rounded-panel bg-surface overflow-hidden ${className}`}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {child}
          {i < items.length - 1 ? <View className="h-px ml-16 bg-separator" /> : null}
        </Fragment>
      ))}
    </View>
  );
}
