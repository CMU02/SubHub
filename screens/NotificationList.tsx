import { Text, View } from "react-native";
import styled from "styled-components";

const Container = styled(View)`
  flex: 1;
`;
const Title = styled(Text)``;

export default function NotificationList() {
  return (
    <Container>
      <Title>알림 목록</Title>
    </Container>
  );
}
