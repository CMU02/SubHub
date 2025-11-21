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

export default function TermsOfService() {
  const theme = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Content contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Title style={{ color: theme.text }}>{t("termsOfService.title")}</Title>
        <UpdateDate style={{ color: theme.textSecondary }}>
          {t("termsOfService.lastUpdated")}
        </UpdateDate>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article1Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article1Content")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article2Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article2Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article2Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article3Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article3Content")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article4Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article4Item1")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article4Item2")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article4Item3")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article4Item4")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article5Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article5Content")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article5Items")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article6Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article6Content")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article7Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article7Item1")}
        </Paragraph>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article7Item2")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.article8Title")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.article8Content")}
        </Paragraph>

        <SectionTitle style={{ color: theme.text }}>
          {t("termsOfService.appendixTitle")}
        </SectionTitle>
        <Paragraph style={{ color: theme.text }}>
          {t("termsOfService.appendixContent")}
        </Paragraph>
      </Content>
    </Container>
  );
}
