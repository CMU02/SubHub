// 구독 추가 흐름의 스택: 폼(AddForm) → 아이콘 선택(IconSelection)
// 추가 방법 시트의 [인기 서비스에서 고르기](entry: "preset")로 열면 목록(PresetList)이 첫 화면이고, 폼은 그 위에 쌓임
// iOS는 이 스택 전체가 하나의 시트로 떠서 아이콘 선택도 시트 안에서 밀려 들어옴 (Figma add-icon-ios).
// 루트 스택에 아이콘 선택을 두면 iOS에서 시트 뒤(아래 화면)에 쌓이므로 따로 둠.
// 사진 촬영 화면이 넘긴 파라미터(루트의 AddSubscription)는 첫 화면 파라미터로 그대로 넘김

import { type RouteProp, useRoute } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Platform } from "react-native";
import { MenuHost } from "../components/SelectMenu";
import AddSubscription from "../screens/add-subscription";
import IconSelection from "../screens/IconSelection";
import PresetList from "../screens/preset-list";
import { InSheetProvider } from "./tabBarInset";
import type { AddFlowStackList, RootStackList } from "./types";
import { useStackScreenOptions } from "./useStackScreenOptions";

const Stack = createNativeStackNavigator<AddFlowStackList>();

export default function AddFlowStack() {
  const route = useRoute<RouteProp<RootStackList, "AddSubscription">>();
  const screenOptions = useStackScreenOptions();
  // iOS 시트 안의 메뉴(카테고리·통화·결제 수단)는 시트 안에 그림 (SelectMenu 참고)
  const navigator = (
    <Stack.Navigator
      initialRouteName={route.params?.entry === "preset" ? "PresetList" : "AddForm"}
      screenOptions={{
        ...screenOptions,
        // iOS: 각 화면이 38 모서리 바탕을 직접 그림 (MainStack 참고)
        contentStyle: { backgroundColor: "transparent" },
      }}
    >
      <Stack.Screen name="PresetList" component={PresetList} />
      <Stack.Screen name="AddForm" component={AddSubscription} initialParams={route.params} />
      <Stack.Screen name="IconSelection" component={IconSelection} />
    </Stack.Navigator>
  );
  return (
    <InSheetProvider>
      {Platform.OS === "ios" ? <MenuHost name="add-flow-sheet">{navigator}</MenuHost> : navigator}
    </InSheetProvider>
  );
}
