import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { supabase } from "../utils/supabase";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const FormContainer = styled(View)`
  padding: 24px;
`;

const InputGroup = styled(View)`
  margin-bottom: 24px;
`;

const Label = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 16px;
  margin-bottom: 8px;
`;

const StyledTextInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: 16px;
  border-radius: 12px;
  border-width: 1px;
`;

const ButtonContainer = styled(View)`
  padding: 24px;
`;

const SaveButton = styled(TouchableOpacity)`
  padding: 16px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;

const ButtonText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: white;
`;

const LoadingOverlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  align-items: center;
  justify-content: center;
`;

// Types
interface AddSubscriptionProps {
  route: RouteProp<MainStackList, "AddSubscription">;
  navigation: NativeStackNavigationProp<MainStackList, "AddSubscription">;
}

export default function AddSubscription() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "AddSubscription">>();
  const insets = useSafeAreaInsets();

  // State - route params에서 초기값 설정
  const [serviceName, setServiceName] = useState<string>(
    route.params?.serviceName || ""
  );
  const [price, setPrice] = useState<string>(
    route.params?.price ? String(route.params.price) : ""
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<{
    serviceName?: string;
    price?: string;
  }>({});

  // 유효성 검증 함수
  const validateForm = (): boolean => {
    const newErrors: { serviceName?: string; price?: string } = {};

    // 서비스 이름 검증
    if (!serviceName || serviceName.trim() === "") {
      Alert.alert("입력 오류", "서비스 이름을 입력해주세요");
      return false;
    }

    // 요금 검증
    const priceNumber = parseFloat(price);
    if (!price || isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert("입력 오류", "유효한 요금을 입력해주세요");
      return false;
    }

    setErrors(newErrors);
    return true;
  };

  // 저장 핸들러
  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      // 현재 사용자 가져오기
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        Alert.alert("오류", "로그인이 필요합니다");
        setIsLoading(false);
        return;
      }

      // Supabase에 구독 정보 저장
      const { data, error } = await supabase.from("subscriptions").insert([
        {
          user_id: user.id,
          service_name: serviceName.trim(),
          price: parseFloat(price),
        },
      ]);

      if (error) {
        throw error;
      }

      // 성공 메시지 표시
      Alert.alert("성공", "구독이 추가되었습니다", [
        {
          text: "확인",
          onPress: () => {
            // 홈 화면으로 이동
            navigation.navigate("Home");
          },
        },
      ]);
    } catch (error: any) {
      console.error("구독 저장 오류:", error);

      // 에러 타입에 따른 메시지 표시
      if (error.message?.includes("network")) {
        Alert.alert("네트워크 오류", "네트워크 연결을 확인해주세요");
      } else {
        Alert.alert("오류", "구독 추가에 실패했습니다. 다시 시도해주세요");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ContentContainer
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <FormContainer>
            {/* 서비스 이름 입력 */}
            <InputGroup>
              <Label style={{ color: theme.text }}>서비스 이름</Label>
              <StyledTextInput
                value={serviceName}
                onChangeText={setServiceName}
                placeholder="예: Netflix, 유튜브 프리미엄"
                placeholderTextColor={theme.text + "80"}
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.text + "30",
                  color: theme.text,
                }}
              />
            </InputGroup>

            {/* 요금 입력 */}
            <InputGroup>
              <Label style={{ color: theme.text }}>요금</Label>
              <StyledTextInput
                value={price}
                onChangeText={setPrice}
                placeholder="예: 9900"
                placeholderTextColor={theme.text + "80"}
                keyboardType="numeric"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.text + "30",
                  color: theme.text,
                }}
              />
            </InputGroup>
          </FormContainer>
        </ContentContainer>

        {/* 저장 버튼 */}
        <ButtonContainer style={{ paddingBottom: insets.bottom }}>
          <SaveButton
            disabled={isLoading}
            onPress={handleSave}
            style={{
              backgroundColor: isLoading ? theme.text + "50" : "#007AFF",
            }}
          >
            <ButtonText>구독 추가하기</ButtonText>
          </SaveButton>
        </ButtonContainer>
      </KeyboardAvoidingView>

      {/* 로딩 오버레이 */}
      {isLoading && (
        <LoadingOverlay>
          <ActivityIndicator size="large" color="white" />
        </LoadingOverlay>
      )}
    </Container>
  );
}
