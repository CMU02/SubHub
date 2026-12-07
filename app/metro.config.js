// Sentry: 번들·소스맵에 Debug ID를 부여해 릴리스 오류의 스택 트레이스를 원본 코드로 복원
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
// Uniwind: Tailwind CSS v4 → React Native 스타일 (반드시 가장 바깥 래퍼)
const { withUniwindConfig } = require("uniwind/metro");

const config = getSentryExpoConfig(__dirname);

module.exports = withUniwindConfig(config, {
  cssEntryFile: "./global.css",
  dtsFile: "./uniwind-types.d.ts",
});
