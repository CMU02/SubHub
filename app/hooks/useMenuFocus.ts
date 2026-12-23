// 추가 메뉴가 열리고 닫힐 때 스크린 리더 초점을 옮김 (VoiceOver·TalkBack)
// 열리면 메뉴의 첫 항목으로, 닫히면 메뉴를 연 버튼으로. 처음 그릴 때는 옮기지 않음
import { type ComponentRef, type RefObject, useEffect, useRef } from "react";
import { AccessibilityInfo, type View } from "react-native";

type ViewRef = RefObject<ComponentRef<typeof View> | null>;

// 메뉴가 나타나 초점을 받을 수 있게 된 뒤에 옮김
const DELAY_MS = 120;

export function useMenuFocus(open: boolean, firstItem: ViewRef, trigger: ViewRef) {
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    const timer = setTimeout(() => {
      const target = (open ? firstItem : trigger).current;
      if (target) AccessibilityInfo.sendAccessibilityEvent(target, "focus");
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [open, firstItem, trigger]);
}
