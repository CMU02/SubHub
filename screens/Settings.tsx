import { Text, View } from "react-native";
import styled from "styled-components";

const Container = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;
const Title = styled(Text)`
  font-size: 30px;
  font-family: "Paperlogy-SemiBold";
`;

export default function Settings() {
  return (
    <Container>
      <Title>함께 소통하며</Title>
    </Container>
  );
}
