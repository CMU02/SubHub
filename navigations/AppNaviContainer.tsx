import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { Session } from "@supabase/supabase-js";
import { supabase } from "../utils/supabase/supabase";
import MainStack from "./MainStack";
import AuthStack from "./AuthStack";
import { View, ActivityIndicator } from "react-native";
import { useColors } from "../context/ThemeProvider";

export default function AppNaviContainer() {
  const theme = useColors();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 현재 세션 가져오기
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoading(false);
    });

    // 인증 상태 변화 감지
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 로딩 중일 때 스플래시 화면 표시
  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: theme.bg,
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}
