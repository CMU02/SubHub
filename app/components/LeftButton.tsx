import { useNavigation } from "@react-navigation/native";
import { useColors } from "../context/ThemeProvider";
import { Text, TouchableOpacity } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { useTranslation } from "../hooks/useTranslation";

export default function LeftButton() {
  const theme = useColors();
  // 루트 스택과 탭 스택 둘 다에서 씀. 뒤로만 가므로 화면 목록을 가리지 않음
  const navigation = useNavigation();
  const { t } = useTranslation();

  return (
    <TouchableOpacity
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
      }}
      onPress={() => navigation.goBack()}
    >
      <ChevronLeft size={20} color={theme.text} />
      <Text
        style={{
          fontFamily: "Paperlogy-Regular",
          fontSize: 16,
          color: theme.text,
        }}
      >
        {t("common.back")}
      </Text>
    </TouchableOpacity>
  );
}
