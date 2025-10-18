import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import OptionCard from "../components/choose-subscrition-source/OptionCard";
import { ScrollView, Text, View } from "react-native";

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

  const handlePhotoOCR = () => {
    navigation.navigate("CameraCapture");
  };
  const handleDocumentUpload = () => {};
  const handleDirectAdd = () => {};

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <SectionContainer>
        <SectionTitle color={theme.text}>
          어떤 방식으로 추가하시겠어요?
        </SectionTitle>
        <SectionDescription color={theme.textSecondary}>
          구독 정보를 추가할 방법을 선택해주세요.{"\n"}각 방식에 따라 다른
          정보를 입력할 수 있어요.
        </SectionDescription>
      </SectionContainer>
      <Content>
        <OptionCard
          title="사진 촬영으로 추가하기"
          description={`청구서나 영수증 촬영하면 자동으로 구독정보를 인식해드려요.\n빠르고 정확한 추천 방법입니다.`}
          iconName="camera"
          iconColor={theme.primary}
          badge="추천"
          onPress={handlePhotoOCR}
          badgeColor={theme.primary}
        />
        <OptionCard
          title="문서로 추가하기"
          description={`PDF 파일을 업로드 해서 구독 정보를 추가할 수 있어요.\n파일에 있는 문서를 활용하고 싶을 때 유용해요.`}
          iconName="document-text"
          iconColor={theme.secondary}
          onPress={handleDocumentUpload}
        />
        <OptionCard
          title="직접 추가하기"
          description={`자동 등록되지 않은 구독을 직접 입력해 등록합니다.`}
          iconName="add-circle-outline"
          iconColor={theme.primaryFg}
          onPress={handleDirectAdd}
        />
      </Content>
    </Container>
  );
}
