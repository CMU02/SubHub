import {
  DarkTheme,
  DefaultTheme,
  type InitialState,
  NavigationContainer,
  type Theme,
} from "@react-navigation/native";
import React, { useMemo } from "react";
import { useCSSVariable } from "uniwind";
import { useTheme } from "../context/ThemeProvider";
import MainStack from "./MainStack";
import { INITIAL_TAB } from "./MainTabs";
import type { MainTabList } from "./types";

// 개발 빌드에서 앱을 켤 때 바로 열 화면. 릴리스에서는 항상 undefined
// - 상세 샘플(screens/sub-detail/devSample.ts): 처음 탭(INITIAL_TAB)의 스택 안에서 엶.
//   탭 첫 화면 위에 상세를 쌓아 두므로 뒤로·탭 다시 누르기도 실제와 같이 확인할 수 있음
// - 구독 추가 흐름(screens/add-subscription/devSample.ts): 홈 위에 추가 시트를 띄움 (아이콘 선택은 그 안에 쌓음)
// - 촬영 & 피드백(screens/camera-capture/devSample.ts): 홈 위에 사진 촬영 화면을 띄움
// - 설정(screens/settings/devSample.ts): privacy면 설정 탭 스택에 개인정보처리방침을 쌓음
const DEV_INITIAL_STATE: InitialState | undefined = (() => {
  if (!__DEV__) return undefined;
  // 촬영 & 피드백(screens/camera-capture/devSample.ts): 홈 위에 사진 촬영 화면을 쌓음
  const devCapture: typeof import("../screens/camera-capture/devSample") = require("../screens/camera-capture/devSample");
  if (devCapture.opensCamera(devCapture.DEV_CAPTURE_AT_LAUNCH)) {
    return { routes: [{ name: "MainTabs" }, { name: "CameraCapture" }] };
  }
  const devSettings: typeof import("../screens/settings/devSample") = require("../screens/settings/devSample");
  if (devSettings.DEV_SETTINGS_AT_LAUNCH === "privacy") {
    return {
      routes: [
        {
          name: "MainTabs",
          state: {
            routes: [
              {
                name: "Settings",
                state: { routes: [{ name: "SettingsRoot" }, { name: "PrivacyPolicy" }] },
              },
            ],
          },
        },
      ],
    };
  }
  const devAdd: typeof import("../screens/add-subscription/devSample") = require("../screens/add-subscription/devSample");
  const addState = devAdd.DEV_ADD_AT_LAUNCH;
  const addParams = addState ? devAdd.devLaunchParams(addState) : null;
  if (addState && addParams) {
    const formRoute = { name: "AddForm", params: addParams };
    return {
      routes: [
        { name: "MainTabs" },
        {
          name: "AddSubscription",
          params: addParams,
          state: {
            routes:
              addState === "icon"
                ? [
                    formRoute,
                    {
                      name: "IconSelection",
                      params: {
                        selectedIconId: "sparkles",
                        serviceName: "ChatGPT Plus",
                        color: "#00C7BE",
                      },
                    },
                  ]
                : [formRoute],
          },
        },
      ],
    };
  }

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
                routes: [
                  { name: TAB_ROOT[tab] ?? "HomeRoot" },
                  { name: "SubscriptionDetail", params: { subscriptionId } },
                ],
              },
            },
          ],
        },
      },
    ],
  };
})();

export default function AppNaviContainer() {
  // 내비게이션 테마의 dark를 앱 테마(라이트·다크·시스템)에 맞춤.
  // 네이티브 탭(@react-navigation/bottom-tabs 7.22+)은 theme.dark로 OS 탭 바의 colorScheme을 정하므로,
  // 맞추지 않으면 다크 모드에서도 iOS 탭 바가 라이트 모양으로 그려짐
  // 화면 바탕은 각 화면이 직접 칠하고, 전환 중 비치는 바탕만 background 토큰으로 맞춤
  const { isDark } = useTheme();
  const background = useCSSVariable("--background") as string;
  const theme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background } };
  }, [isDark, background]);

  return (
    <NavigationContainer theme={theme} initialState={DEV_INITIAL_STATE}>
      <MainStack />
    </NavigationContainer>
  );
}
