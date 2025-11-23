import { Text, TouchableOpacity, View } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import { SupportedLocale } from "../locales";

const Container = styled(View)`
  gap: 8px;
`;

const LanguageOption = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 12px;
`;

const LanguageContent = styled(View)`
  flex-direction: row;
  align-items: center;
  gap: 12px;
`;

const LanguageText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
`;

const LanguageNativeName = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  opacity: 0.6;
`;

// 지원하는 언어 목록 (Requirements: 3.1, 3.2)
const languages: Array<{
  code: SupportedLocale;
  name: string;
  nativeName: string;
  icon: string;
}> = [
  { code: "en", name: "English", nativeName: "English", icon: "🇺🇸" },
  { code: "ko", name: "Korean", nativeName: "한국어", icon: "🇰🇷" },
  { code: "ja", name: "Japanese", nativeName: "日本語", icon: "🇯🇵" },
];

export default function LanguageSelector() {
  const theme = useColors();
  const { locale, changeLanguage } = useTranslation();

  // 언어 변경 핸들러 (Requirement 3.3)
  const handleLanguageChange = async (newLocale: SupportedLocale) => {
    if (newLocale !== locale) {
      try {
        await changeLanguage(newLocale);
      } catch (error) {
        console.error("언어 변경 실패:", error);
      }
    }
  };

  return (
    <Container>
      {languages.map((language) => {
        const isSelected = locale === language.code;

        return (
          <LanguageOption
            key={language.code}
            style={{
              backgroundColor: theme.surface,
              borderWidth: isSelected ? 2 : 0,
              borderColor: isSelected ? theme.primary : "transparent",
            }}
            onPress={() => handleLanguageChange(language.code)}
          >
            <LanguageContent>
              <Text style={{ fontSize: 24 }}>{language.icon}</Text>
              <View>
                <LanguageText style={{ color: theme.text }}>
                  {language.nativeName}
                </LanguageText>
                <LanguageNativeName style={{ color: theme.textSecondary }}>
                  {language.name}
                </LanguageNativeName>
              </View>
            </LanguageContent>
            {isSelected && (
              <Ionicons
                name="checkmark-circle"
                size={24}
                color={theme.primary}
              />
            )}
          </LanguageOption>
        );
      })}
    </Container>
  );
}
