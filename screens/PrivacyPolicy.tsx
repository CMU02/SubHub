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

const HighlightBox = styled(View)`
  padding: 16px;
  border-radius: 8px;
  margin: 12px 0;
`;

const HighlightText = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Medium";
  line-height: 22px;
`;

export default function PrivacyPolicy() {
  const theme = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Content contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Title style={{ color: theme.text }}>개인정보 처리방침</Title>
        <UpdateDate style={{ color: theme.textSecondary }}>
          최종 수정일: 2025년 11월 15일
        </UpdateDate>

        <Paragraph style={{ color: theme.text }}>
          SubHub(이하 "회사")는 이용자의 개인정보를 중요시하며, 「개인정보
          보호법」, 「정보통신망 이용촉진 및 정보보호 등에 관한 법률」 등 관련
          법령을 준수하고 있습니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          1. 수집하는 개인정보의 항목
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 서비스 제공을 위해 다음과 같은 개인정보를 수집합니다:
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            [필수 정보 - Google 로그인 연동]
          </Text>
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>• 이메일 주소</BulletPoint>
        <BulletPoint style={{ color: theme.text }}>• 프로필 이름</BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • Google 계정 고유 식별자
        </BulletPoint>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            [서비스 이용 과정에서 수집되는 정보]
          </Text>
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 사용자가 직접 촬영하거나 업로드한 이미지 (영수증, 청구서, 화면 캡처
          등)
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • OCR을 통해 추출된 텍스트 데이터 (서비스명, 결제일, 금액 등)
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 구독 서비스 정보 (사용자가 입력한 구독 내역)
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          2. 개인정보의 수집 및 이용 목적
        </SectionTitle>
        <BulletPoint style={{ color: theme.text }}>
          • 회원 식별 및 서비스 이용
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • Google 계정 연동을 통한 간편 로그인
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 구독 서비스 내역 추출 및 자동 목록화 (OCR 분석)
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 구독 정보 저장 및 관리
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 서비스 개선 및 통계 분석
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          3. 개인정보의 보유 및 이용 기간
        </SectionTitle>

        <HighlightBox style={{ backgroundColor: theme.surface }}>
          <HighlightText style={{ color: theme.primary }}>
            ⚠️ 중요: 이미지 처리 정책
          </HighlightText>
        </HighlightBox>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            [업로드된 원본 이미지]
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          업로드된 이미지는 구독 정보 추출(OCR) 목적 달성 즉시 서버에서 복구
          불가능하게 파기됩니다. 회사는 원본 이미지를 저장하지 않습니다.
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            [추출된 텍스트 데이터]
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          추출된 텍스트 정보 중 서비스 목록 관리에 필요한 데이터(서비스명,
          결제일, 금액)는 회원이 서비스를 이용하는 동안 보유하며, 회원 탈퇴 시
          즉시 파기됩니다.
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            [Google 계정 정보]
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          회원 탈퇴 시까지 보유하며, 탈퇴 즉시 파기됩니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          4. 개인정보의 제3자 제공
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 원칙적으로 이용자의 개인정보를 제3자에게 제공하지 않습니다.
          다만, 다음의 경우에는 예외로 합니다:
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 이용자가 사전에 동의한 경우
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 법령의 규정에 의거하거나, 수사 목적으로 법령에 정해진 절차와 방법에
          따라 수사기관의 요구가 있는 경우
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          5. 개인정보의 파기 절차 및 방법
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 개인정보 보유기간의 경과, 처리목적 달성 등 개인정보가
          불필요하게 되었을 때에는 지체없이 해당 개인정보를 파기합니다.
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 전자적 파일 형태: 복구 및 재생이 불가능한 방법으로 영구 삭제
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 종이 문서: 분쇄하거나 소각
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          6. 개인정보의 안전성 확보 조치
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고
          있습니다:
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보의 암호화: 비밀번호 등 중요 정보는 암호화하여 저장 및 관리
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 해킹 등에 대비한 기술적 대책: 백신 프로그램 설치 및 주기적 업데이트
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보 취급 직원의 최소화 및 교육
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          7. 이용자의 권리와 행사 방법
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          이용자는 언제든지 다음과 같은 권리를 행사할 수 있습니다:
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보 열람 요구
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보 정정 요구
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보 삭제 요구
        </BulletPoint>
        <BulletPoint style={{ color: theme.text }}>
          • 개인정보 처리 정지 요구
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          8. 개인정보 보호책임자
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          회사는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 개인정보 처리와
          관련한 정보주체의 불만처리 및 피해구제 등을 위하여 아래와 같이
          개인정보 보호책임자를 지정하고 있습니다.
        </Paragraph>
        <BulletPoint style={{ color: theme.text }}>
          • 이메일: hyeonjun1968@naver.com
        </BulletPoint>

        <SectionTitle style={{ color: theme.text }}>
          9. 개인정보 처리방침의 변경
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          본 개인정보 처리방침은 법령, 정책 또는 보안기술의 변경에 따라 내용의
          추가, 삭제 및 수정이 있을 시에는 변경사항의 시행 7일 전부터 서비스
          내에서 공지할 것입니다.
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>부칙</SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          본 방침은 2025년 11월 15일부터 시행됩니다.
        </Paragraph>
      </Content>
    </Container>
  );
}
