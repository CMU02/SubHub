"use client";
// 서버에서 그린 내용을 감싸 화면에 들어올 때 움직임을 켬 (motion.module.css)
import type { ReactNode } from "react";
import { useEntrance } from "@/lib/useEntrance";

export default function Entrance({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [ref, entrance] = useEntrance<HTMLDivElement>();
  return (
    <div ref={ref} data-entrance={entrance} className={className}>
      {children}
    </div>
  );
}
