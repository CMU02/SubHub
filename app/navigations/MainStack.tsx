// 루트 스택: 하단 탭(MainTabs) 위에 탭 바를 가리는 전체 화면 작업 흐름(사진 촬영·구독 추가)을 띄움
// 탭에서 들어가는 화면(구독 상세 등)은 각 탭 스택(TabStacks.tsx)에 있음. 구조와 타입은 types.ts
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AddSubscription from "../screens/add-subscription";
import CameraCapture from "../screens/CameraCapture";
import IconSelection from "../screens/IconSelection";
import MainTabs from "./MainTabs";
import type { RootStackList } from "./types";
import { useStackScreenOptions } from "./useStackScreenOptions";

const Stack = createNativeStackNavigator<RootStackList>();

export default function MainStack() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack.Navigator initialRouteName="MainTabs" screenOptions={screenOptions}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="CameraCapture" component={CameraCapture} />
      <Stack.Screen
        name="AddSubscription"
        component={AddSubscription}
        options={{
          headerShown: true,
        }}
      />
      {/* 구독 추가 화면에서 여는 아이콘 선택 (탭 밖). 상세에서 열 때는 탭 스택의 아이콘 선택이 열림 */}
      <Stack.Screen
        name="IconSelection"
        component={IconSelection}
        options={{
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
}
