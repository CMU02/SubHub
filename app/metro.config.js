// Sentry: 번들·소스맵에 Debug ID를 부여해 릴리스 오류의 스택 트레이스를 원본 코드로 복원
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);

module.exports = config;
