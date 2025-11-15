import { ScrollView, Text, View } from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Container = styled(View)`
  flex: 1;
`;

const Content = styled(ScrollView)`
  flex: 1;
  padding: 24px;
`;

const Title = styled(Text)`
  font-size: 24px;
  font-family: "Paperlogy-Bold";
  margin-bottom: 8px;
`;

const UpdateDate = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  margin-bottom: 24px;
`;

const SectionTitle = styled(Text)`
  font-size: 18px;
  font-family: "Paperlogy-SemiBold";
  margin-top: 24px;
  margin-bottom: 12px;
`;

const Paragraph = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Regular";
  line-height: 24px;
  margin-bottom: 12px;
`;

const BulletPoint = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Regular";
  line-height: 24px;
  margin-bottom: 8px;
  padding-left: 16px;
`;

export default function TermsOfService() {
  const theme = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Content contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Title style={{ color: theme.text }}>이용약관</Title>
        <UpdateDate style={{ color: theme.textSecondary }}>
          최종 수정일: 2024년 11월 15일
        </UpdateDate>

        <SectionTitle style={{ color: theme.text }}>제1조 (목적)</SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          본 약관은 SubHub(이하 "서비스")가 제공하는 구독 관리 서비스의 이용과
          관련하여 회사와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로
          합니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          제2조 (서비스의 내용)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사가 제공하는 서비스는 다음과 같습니다:
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 구독 서비스 목록 관리 기능
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 카메라 촬영 및 OCR을 통한 구독 내역 자동 추출 기능
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 구독 정보 저장 및 조회 기능
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          제3조 (회원가입 및 계정)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          서비스 이용을 위해서는 Google 계정을 통한 로그인이 필요합니다. 회원은
          본인의 계정 정보를 안전하게 관리할 책임이 있습니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          제4조 (사용자 콘텐츠)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          1. 사용자가 카메라로 촬영하거나 갤러리에서 업로드한 이미지(영수증,
          청구서, 화면 캡처 등)는 '사용자 콘텐츠'에 해당합니다.
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          2. 사용자는 본인이 업로드하는 콘텐츠에 대한 책임이 있으며, 타인의
          정보를 무단으로 촬영하거나 저작권을 침해하는 이미지를 업로드해서는 안
          됩니다.
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          3. 회사는 사용자가 업로드한 이미지를 오직 '구독 정보 추출'이라는
          서비스 제공 목적으로만 제한적으로 사용(OCR 분석)합니다.
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          4. 회사는 업로드된 이미지를 소유하거나 서비스 제공 목적 외의 다른
          용도로 사용하지 않습니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          제5조 (서비스 이용 제한)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 다음 각 호에 해당하는 경우 서비스 이용을 제한하거나 중지할 수
          있습니다:
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 타인의 정보를 도용하거나 부정한 방법으로 서비스를 이용하는 경우
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 서비스의 안정적 운영을 방해하는 행위를 하는 경우
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 관련 법령을 위반하는 경우
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          제6조 (서비스의 변경 및 중단)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 운영상, 기술상의 필요에 따라 제공하고 있는 서비스를 변경하거나
          중단할 수 있습니다. 이 경우 사전에 공지하며, 중대한 변경의 경우 최소
          30일 전에 공지합니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          제7조 (면책조항)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          1. 회사는 천재지변, 전쟁, 기간통신사업자의 서비스 중지 등 불가항력으로
          인해 서비스를 제공할 수 없는 경우 책임이 면제됩니다.
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          2. 회사는 OCR 기능을 통해 추출된 정보의 정확성을 보장하지 않으며,
          사용자는 추출된 정보를 확인하고 수정할 책임이 있습니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          제8조 (분쟁 해결)
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          본 약관과 관련하여 분쟁이 발생한 경우, 회사와 이용자는 성실히 협의하여
          해결하도록 노력합니다. 협의가 이루어지지 않을 경우 대한민국 법률에
          따라 관할 법원에서 해결합니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>부칙</SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          본 약관은 2024년 11월 15일부터 시행됩니다.
        </Paragraph>
      </Content>
    </Container>
  );
}
