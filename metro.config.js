const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Tesseract.js를 위한 asset 확장자 추가
config.resolver.assetExts.push(
  // Tesseract.js 언어 데이터 파일
  "traineddata"
);

module.exports = config;
