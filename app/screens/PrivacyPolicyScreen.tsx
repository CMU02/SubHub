import { View, Text, ScrollView } from "react-native";
import { useBottomContentPadding } from "../navigations/tabBarInset";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import { _spacing, _borderRadius } from "../utils/responsive";

const Container = styled(View)`
  flex: 1;
`;

const Content = styled(ScrollView)`
  flex: 1;
`;

const Section = styled(View)`
  margin-bottom: ${_spacing * 2}px;
`;

const SectionTitle = styled(Text)`
  font-size: 18px;
  font-family: "Paperlogy-Bold";
  margin-bottom: ${_spacing}px;
`;

const SectionContent = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Regular";
  line-height: 24px;
`;

const ListItem = styled(View)`
  flex-direction: row;
  align-items: flex-start;
  margin-top: ${_spacing * 0.5}px;
`;

const Bullet = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Regular";
  margin-right: 8px;
`;

const ListText = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Regular";
  flex: 1;
  line-height: 22px;
`;

const EffectiveDate = styled(Text)`
  font-size: 13px;
  font-family: "Paperlogy-Regular";
  margin-bottom: ${_spacing * 2}px;
  opacity: 0.7;
`;

const ContactInfo = styled(View)`
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: ${_borderRadius * 0.5}px;
  padding: ${_spacing}px;
  margin-top: ${_spacing}px;
`;

const ContactText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  line-height: 22px;
`;

export default function PrivacyPolicyScreen() {
  const theme = useColors();
  // 설정 탭 스택 안에 있어 하단 탭 바가 보이므로 그만큼 비움
  const bottomPadding = useBottomContentPadding(_spacing * 3);
  const { t } = useTranslation();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Content
        contentContainerStyle={{
          padding: _spacing * 1.67,
          paddingBottom: bottomPadding,
        }}
      >
        <EffectiveDate style={{ color: theme.textSecondary }}>
          {t("privacyPolicy.effectiveDate")}
        </EffectiveDate>

        <SectionContent
          style={{ color: theme.text, marginBottom: _spacing * 2 }}
        >
          {t("privacyPolicy.intro")}
        </SectionContent>

        {/* 1. 개인정보 수집 안내 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section1Title")}
          </SectionTitle>
          <SectionContent style={{ color: theme.text }}>
            {t("privacyPolicy.section1Content")}
          </SectionContent>
        </Section>

        {/* 2. 카메라 권한 사용 안내 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section2Title")}
          </SectionTitle>
          <SectionContent style={{ color: theme.text }}>
            {t("privacyPolicy.section2Intro")}
          </SectionContent>
          <ListItem>
            <Bullet style={{ color: theme.primary }}>✓</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2Purpose")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.primary }}>✓</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2Promise1")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.primary }}>✓</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2Promise2")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.primary }}>✓</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2Promise3")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.primary }}>✓</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2Promise4")}
            </ListText>
          </ListItem>
        </Section>

        {/* 2-1. 개인정보의 제3자 제공 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section2ThirdPartyTitle")}
          </SectionTitle>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2ThirdPartyProvider")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2ThirdPartyPurpose")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2ThirdPartyItems")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2ThirdPartyRetention")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section2ThirdPartyNote")}
            </ListText>
          </ListItem>
        </Section>

        {/* 3. 사용자의 권리 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section3Title")}
          </SectionTitle>
          <SectionContent style={{ color: theme.text }}>
            {t("privacyPolicy.section3Intro")}
          </SectionContent>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section3Right1")}
            </ListText>
          </ListItem>
          <ListItem>
            <Bullet style={{ color: theme.text }}>•</Bullet>
            <ListText style={{ color: theme.text }}>
              {t("privacyPolicy.section3Right2")}
            </ListText>
          </ListItem>
        </Section>

        {/* 4. 문의 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section4Title")}
          </SectionTitle>
          <SectionContent style={{ color: theme.text }}>
            {t("privacyPolicy.section4Content")}
          </SectionContent>
          <ContactInfo style={{ backgroundColor: theme.surface }}>
            <ContactText style={{ color: theme.text }}>
              {t("privacyPolicy.developer")}: CMU02
            </ContactText>
            <ContactText style={{ color: theme.text }}>
              {t("privacyPolicy.email")}: hyeonjun1968@naver.com
            </ContactText>
          </ContactInfo>
        </Section>

        {/* 5. 개인정보처리방침의 변경 */}
        <Section>
          <SectionTitle style={{ color: theme.text }}>
            {t("privacyPolicy.section5Title")}
          </SectionTitle>
          <SectionContent style={{ color: theme.text }}>
            {t("privacyPolicy.section5Content")}
          </SectionContent>
        </Section>
      </Content>
    </Container>
  );
}
