import { ScrollView, Text, View } from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "../hooks/useTranslation";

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
  const { t } = useTranslation();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Content contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Title style={{ color: theme.text }}>{t("privacyPolicy.title")}</Title>
        <UpdateDate style={{ color: theme.textSecondary }}>
          {t("privacyPolicy.lastUpdated")}
        </UpdateDate>

        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.intro")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section1Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section1Content")}
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section1Required")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section1RequiredItems")}
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section1Service")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section1ServiceItems")}
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section1Ads")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section1AdsItems")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section2Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section2Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section3Title")}
        </SectionTitle>

        <HighlightBox style={{ backgroundColor: theme.surface }}>
          <HighlightText style={{ color: theme.primary }}>
            {t("privacyPolicy.section3Warning")}
          </HighlightText>
        </HighlightBox>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section3Images")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section3ImagesContent")}
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section3Text")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section3TextContent")}
        </Paragraph>

        <Paragraph style={{ color: theme.text }}>
          <Text style={{ fontFamily: "Paperlogy-SemiBold" }}>
            {t("privacyPolicy.section3Google")}
          </Text>
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section3GoogleContent")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section4Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section4Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section4Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section5Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section5Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section5Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section6Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section6Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section6Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section7Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section7Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section7Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section8Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section8Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section8Email")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.section9Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.section9Content")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("privacyPolicy.appendixTitle")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("privacyPolicy.appendixContent")}
        </Paragraph>
      </Content>
    </Container>
  );
}
