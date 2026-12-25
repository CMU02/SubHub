"use client";
// 화면에 들어올 때 한 번 재생하는 움직임의 단계.
// 처음 HTML은 늘 마지막 모습이고, 아직 화면 아래에 있을 때만 시작 모습으로 되돌려 놓음.
// 그래서 JS가 꺼져 있거나 동작 줄이기를 켜면 움직임 없이 내용이 그대로 보임
import { type RefObject, useEffect, useRef, useState } from "react";

export type Entrance = "still" | "wait" | "play";

export function useEntrance<T extends Element>(): [RefObject<T | null>, Entrance] {
  const ref = useRef<T>(null);
  const [entrance, setEntrance] = useState<Entrance>("still");

  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < innerHeight) return;
    setEntrance("wait");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setEntrance("play");
        observer.disconnect();
      },
      // 화면 아래에서 1/4쯤 올라왔을 때
      { rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, entrance];
}
