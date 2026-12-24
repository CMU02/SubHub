import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 정적 사이트로 내보내 Cloudflare Workers 정적 자산으로 올림 (wrangler.jsonc). 서버 기능을 쓰지 않음
  output: "export",
  // 앱과 함께 쓰는 배치 계산(@subhub/shared)은 TypeScript 소스를 그대로 내보냄
  transpilePackages: ["@subhub/shared"],
  // 언어마다 루트 레이아웃이 따로라 404 페이지를 만들 공통 레이아웃이 없음 (src/app/global-not-found.tsx)
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      // Tailwind는 globals.css에서만 씀. 모든 *.css에 걸면 CSS 모듈의 클래스 이름이 바뀌지 않아 스타일이 빠짐
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
