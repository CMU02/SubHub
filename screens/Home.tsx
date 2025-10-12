import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import styled from "styled-components";
import EmptyState from "../components/EmptyState";
import Header from "../components/home/Header";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { View } from "react-native";

const Container = styled(View)`
  flex: 1;
`;

export default function Home() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();

  const goToChooseSubscription = () =>
    navigation.navigate("ChooseSubscriptionSource");

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header />
      <EmptyState
        type="no-subscriptions"
        onChooseAddSubscription={goToChooseSubscription}
      />
    </Container>
  );
}
