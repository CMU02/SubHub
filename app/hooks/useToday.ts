// 오늘 날짜 (0시 기준). 화면이 보이는 동안 날이 바뀌면 새 날짜로 바꿈:
// 화면으로 돌아올 때, 앱이 다시 켜질 때, 자정이 될 때 확인. 보이지 않는 동안에는 돌아올 때 바꿈
import { useIsFocused } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { startOfDay } from "../domain/billing";

export function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const refresh = useCallback(() => {
    const now = startOfDay(new Date());
    setToday((prev) => (prev.getTime() === now.getTime() ? prev : now));
  }, []);

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => sub.remove();
  }, [focused, refresh]);

  useEffect(() => {
    if (!focused) return;
    // 보고 있는 날의 다음 자정 직후 1초에 확인 (타이머가 조금 일찍 깨어나도 날이 바뀐 뒤가 되도록)
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const id = setTimeout(refresh, Math.max(0, midnight.getTime() - Date.now() + 1000));
    return () => clearTimeout(id);
  }, [focused, today, refresh]);

  return today;
}
