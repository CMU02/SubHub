import { useNavigation } from "@react-navigation/native";
import { useColors } from "../context/ThemeProvider";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import { Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "../hooks/useTranslation";

export default function LeftButton() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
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
      <Ionicons name="chevron-back" size={20} color={theme.text} />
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
