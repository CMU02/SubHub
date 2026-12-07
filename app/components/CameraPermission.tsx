// 카메라 권한 안내 (Figma capture permission). 앱 테마(라이트·다크)를 따름
// - 왼쪽 위 ✕ → 가운데: 80 원(surface) 속 카메라 아이콘 → 제목(Title Medium) → 이유(Body ink-2)
//   → 전송 안내(Footnote ink-3, "사진은 글자 인식을 위해서만 전송되고…") → Primary · Outline("직접 입력")
// - 다시 물을 수 없으면(거부됨) Primary가 "설정 열기"로 바뀌고 이유 문구도 설정 안내로 바뀜

import { Camera, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "./Button";
import { useTokenColors } from "./useTokenColors";

interface CameraPermissionProps {
  title: string;
  body: string;
  note: string;
  primaryLabel: string;
  manualLabel: string;
  closeLabel: string;
  onPrimary: () => void;
  onManual: () => void;
  onClose: () => void;
}

export default function CameraPermission({
  title,
  body,
  note,
  primaryLabel,
  manualLabel,
  closeLabel,
  onPrimary,
  onManual,
  onClose,
}: CameraPermissionProps) {
  const insets = useSafeAreaInsets();
  const { ink, ink2 } = useTokenColors();
  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        hitSlop={4}
        className="size-11 ml-[18px] mt-1.5 items-center justify-center active:opacity-60"
      >
        <X size={24} strokeWidth={2} color={ink} />
      </Pressable>
      {/* 시안처럼 가운데보다 조금 위에 둠 */}
      <View className="flex-1 justify-center px-8 pb-[124px]">
        <View className="self-center size-20 rounded-full bg-surface items-center justify-center">
          <Camera size={30} strokeWidth={1.75} color={ink2} />
        </View>
        <Text className="type-title-medium text-ink text-center mt-5" accessibilityRole="header">
          {title}
        </Text>
        <Text className="type-body text-ink-2 text-center mt-2">{body}</Text>
        <Text className="type-footnote text-ink-3 text-center mt-3">{note}</Text>
        <View className="gap-3 mt-8">
          <Button label={primaryLabel} onPress={onPrimary} />
          <Button variant="outline" label={manualLabel} onPress={onManual} />
        </View>
      </View>
    </View>
  );
}
