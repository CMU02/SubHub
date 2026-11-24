import React from "react";
import { NavigationContainer, type InitialState } from "@react-navigation/native";
import MainStack from "./MainStack";
import { INITIAL_TAB } from "./MainTabs";
import type { MainTabList } from "./types";

// 개발 빌드에서 앱을 켤 때 상세 샘플(screens/sub-detail/devSample.ts)을 처음 탭(INITIAL_TAB)의 스택 안에서 바로 엶.
// 탭 첫 화면 위에 상세를 쌓아 두므로 뒤로·탭 다시 누르기도 실제와 같이 확인할 수 있음. 릴리스에서는 항상 undefined
const DEV_INITIAL_STATE: InitialState | undefined = (() => {
  if (!__DEV__) return undefined;
  const devDetail: typeof import("../screens/sub-detail/devSample") = require("../screens/sub-detail/devSample");
  if (!devDetail.DEV_DETAIL_AT_LAUNCH) return undefined;
  // 설정 탭에는 상세가 없으므로 홈에서 엶
  const TAB_ROOT: Partial<Record<keyof MainTabList, string>> = {
    Home: "HomeRoot",
    UpcomingPayments: "UpcomingRoot",
    Analytics: "AnalyticsRoot",
  };
  const tab = TAB_ROOT[INITIAL_TAB] ? INITIAL_TAB : "Home";
  const subscriptionId = devDetail.devSampleId(devDetail.DEV_DETAIL_AT_LAUNCH.sample);
  return {
    routes: [
      {
        name: "MainTabs",
        state: {
          routes: [
            {
              name: tab,
              state: {
                routes: [{ name: TAB_ROOT[tab] ?? "HomeRoot" }, { name: "SubscriptionDetail", params: { subscriptionId } }],
              },
            },
          ],
        },
      },
    ],
  };
})();

export default function AppNaviContainer() {
  return (
    <NavigationContainer initialState={DEV_INITIAL_STATE}>
      <MainStack />
    </NavigationContainer>
  );
}
