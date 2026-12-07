// ⚠️ 개발 전용: 시뮬레이터에는 카메라가 없어 미리보기 자리에 그리는 대체 화면 (Figma의 "카메라 미리보기 (대체 화면)")
// cameraCapture.screen이 개발 상태(devSample.ts)로 열렸을 때만 `__DEV__` 분기 안에서 require함
import { Text, View } from "react-native";

const LINES = [0.6, 0.85, 0.45, 0.75, 0.85, 0.4, 0.66];

export default function DevPreview() {
  return (
    <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
      <View className="w-[220px] h-[304px] rounded-[2px] bg-outline px-5 pt-[14px]">
        <Text className="type-footnote-medium text-ink">카메라 미리보기 (대체 화면)</Text>
        <View className="mt-2 gap-3">
          {LINES.map((w, i) => (
            <View
              // biome-ignore lint/suspicious/noArrayIndexKey: 개발용 고정 자리 표시 줄
              key={i}
              className="h-2 rounded-full bg-ink-3/60"
              style={{ width: `${w * 100}%` }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
