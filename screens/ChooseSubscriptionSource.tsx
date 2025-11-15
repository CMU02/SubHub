import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import OptionCard from "../components/choose-subscrition-source/OptionCard";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";

const Container = styled(ScrollView)`
  flex: 1;
`;
const SectionContainer = styled(View)`
  padding: 0 16px;
  margin: 20px 0;
`;
const SectionTitle = styled(Text)<{ color: string }>`
  font-size: 20px;
  font-family: "Paperlogy-SemiBold";
  line-height: 24px;
  margin-bottom: 10px;
  color: ${(props) => props.color};
`;
const SectionDescription = styled(Text)<{ color: string }>`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  color: ${(props) => props.color};
`;
const Content = styled(View)`
  padding: 0 16px;
`;

export default function ChooseSubscriptionSource() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();

  const handlePhotoOCR = () => {
    navigation.navigate("CameraCapture");
  };
  const handleDocumentUpload = () => {};

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <SectionContainer>
        <SectionTitle color={theme.text}>
          {t("addSubscription.title")}
        </SectionTitle>
        <SectionDescription color={theme.textSecondary}>
          {t("addSubscription.manualButton")}
        </SectionDescription>
      </SectionContainer>
      <Content>
        <OptionCard
          title={t("addSubscription.scanButton")}
          description={t("addSubscription.ocrScanning")}
          iconName="camera"
          iconColor={theme.primary}
          badge={t("common.confirm")}
          onPress={handlePhotoOCR}
          badgeColor={theme.primary}
        />
        <OptionCard
          title={t("addSubscription.uploadButton")}
          description={t("addSubscription.ocrSuccess")}
          iconName="document-text"
          iconColor={theme.secondary}
          onPress={handleDocumentUpload}
        />
        {/* <OptionCard
          title="직접 추가하기"
          description={`자동 등록되지 않은 구독을 직접 입력해 등록합니다.`}
          iconName="add-circle-outline"
          iconColor={theme.primaryFg}
          onPress={handleDirectAdd}
        /> */}
      </Content>
    </Container>
  );
}
