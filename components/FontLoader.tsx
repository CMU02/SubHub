import { PropsWithChildren, useEffect } from "react";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

export default function FontLoader({ children }: PropsWithChildren) {
  const [loaded, error] = useFonts({
    // Paperlogy 핵심 폰트 (4개)
    "Paperlogy-Regular": require("../assets/fonts/Paperlogy-4Regular.ttf"),
    "Paperlogy-Medium": require("../assets/fonts/Paperlogy-5Medium.ttf"),
    "Paperlogy-SemiBold": require("../assets/fonts/Paperlogy-6SemiBold.ttf"),
    "Paperlogy-Bold": require("../assets/fonts/Paperlogy-7Bold.ttf"),
    // Google 로그인 버튼용 폰트
    "Roboto-Medium": require("../assets/fonts/Roboto-Medium.ttf"),
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return <>{children}</>;
}
