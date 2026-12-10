import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 정적 사이트로 내보내 Cloudflare Workers 정적 자산으로 올림 (wrangler.jsonc). 서버 기능을 쓰지 않음
  output: "export",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
