// 루트 스택: 하단 탭(MainTabs) 위에 탭 바를 가리는 작업 흐름(사진 촬영·구독 추가)을 띄움
// 탭에서 들어가는 화면(구독 상세 등)은 각 탭 스택(TabStacks.tsx)에 있음. 구조와 타입은 types.ts
// - 구독 추가: iOS는 38pt 모서리 시트(DESIGN.md Overlays → Sheet iOS), Android는 아래에서 올라오는 전체 화면(M3 full-screen dialog)

import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Platform } from "react-native";
import CameraCapture from "../screens/camera-capture";
import AddFlowStack from "./AddFlowStack";
import MainTabs from "./MainTabs";
import type { RootStackList } from "./types";
import { useStackScreenOptions } from "./useStackScreenOptions";

const Stack = createNativeStackNavigator<RootStackList>();

// 카메라 화면은 앱 테마와 상관없이 항상 어두우므로 iOS 상태 표시줄 글자를 밝게 고정
// (iOS는 화면 안의 expo-status-bar StatusBar 대신 이 화면 옵션을 따름. useStackScreenOptions 참고)
const CAMERA_OPTIONS = { statusBarStyle: "light" } as const;

const ADD_FLOW_OPTIONS =
  Platform.OS === "ios"
    ? ({
        presentation: "modal",
        // 시스템 시트 모서리(iOS 18은 약 10)보다 큰 38을 그리려고 바탕을 비우고 안쪽 화면이 둥근 바탕을 그림
        contentStyle: { backgroundColor: "transparent" },
      } as const)
    : ({ animation: "slide_from_bottom" } as const);

export default function MainStack() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack.Navigator initialRouteName="MainTabs" screenOptions={screenOptions}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="CameraCapture" component={CameraCapture} options={CAMERA_OPTIONS} />
      <Stack.Screen name="AddSubscription" component={AddFlowStack} options={ADD_FLOW_OPTIONS} />
    </Stack.Navigator>
  );
}
