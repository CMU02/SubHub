// 결제 알림 행 (DESIGN.md "Reminder row", Selection → Switch On):
// "결제 알림 / 결제일 하루 전 오전 9시" + OS 기본 스위치 (켜짐은 민트 트랙, iOS 꺼짐 트랙은 ios-fill)
// 알림 권한이 꺼져 있으면 구분선 아래 안내 문구와 "설정 열기"를 붙임
import { Platform, Pressable, Switch, Text, View } from "react-native";

const IS_ANDROID = Platform.OS === "android";

interface ReminderRowProps {
  title: string;
  detail: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** 권한 요청·저장 중에는 잠시 막음 */
  busy?: boolean;
  /** 알림 권한이 꺼진 상태 안내 */
  denied?: {
    message: string;
    actionLabel: string;
    onAction: () => void;
  };
}

export default function ReminderRow({
  title,
  detail,
  value,
  onValueChange,
  busy = false,
  denied,
}: ReminderRowProps) {
  return (
    <View className="mx-4 rounded-panel bg-surface overflow-hidden">
      <View className="flex-row items-center gap-3 px-4 min-h-18 py-3">
        <View className="flex-1">
          <Text className="type-body-strong text-ink">{title}</Text>
          <Text className="type-footnote text-ink-2">{detail}</Text>
        </View>
        {/* iOS Switch는 스스로 위쪽에 붙으므로(alignSelf: flex-start) 감싸서 줄 가운데에 둠 */}
        <View>
          <Switch
            value={value}
            onValueChange={onValueChange}
            disabled={busy}
            accessibilityLabel={title}
            accessibilityHint={detail}
            trackColorOnClassName="accent-brand"
            // iOS 꺼짐 트랙은 OS가 그리는 ios-fill 그대로 (배경색을 덧칠하면 반투명이 겹쳐 진해짐)
            trackColorOffClassName={IS_ANDROID ? "accent-control-fill" : "accent-ios-fill"}
            // Android M3: 켜짐 손잡이 on-brand, 꺼짐 손잡이 ink-3. iOS는 OS 기본 흰 손잡이
            thumbColorClassName={
              IS_ANDROID ? (value ? "accent-on-brand" : "accent-ink-3") : undefined
            }
          />
        </View>
      </View>

      {denied ? (
        <>
          <View className="h-px ml-4 bg-separator" />
          <View className="flex-row items-center gap-3 pl-4 pr-4 py-3">
            <Text className="type-footnote text-ink-2 flex-1">{denied.message}</Text>
            <Pressable
              onPress={denied.onAction}
              accessibilityRole="button"
              accessibilityLabel={denied.actionLabel}
              hitSlop={12}
              className="active:opacity-60"
            >
              <Text className="type-body-strong text-brand-ink">{denied.actionLabel}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </View>
  );
}
