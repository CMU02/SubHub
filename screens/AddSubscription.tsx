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
  Modal,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { createSubscription } from "../services/subscriptionService";
import { uploadImage, FileInfo } from "../services/storageService";
import * as notificationService from "../services/notificationService";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const FormContainer = styled(View)`
  padding: 20px;
`;

const SectionCard = styled(View)`
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.1;
  shadow-radius: 8px;
  elevation: 3;
`;

const SectionTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 18px;
  margin-bottom: 16px;
`;

const InputGroup = styled(View)`
  margin-bottom: 16px;
`;

const Label = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 8px;
  opacity: 0.7;
`;

const InputContainer = styled(View)`
  flex-direction: row;
  align-items: center;
  border-radius: 12px;
  padding: 14px 16px;
  border-width: 1.5px;
`;

const InputIcon = styled(View)`
  margin-right: 12px;
`;

const StyledTextInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

const ButtonContainer = styled(View)`
  padding: 20px;
`;

const SaveButton = styled(TouchableOpacity)`
  padding: 18px;
  border-radius: 16px;
  align-items: center;
  justify-content: center;
  flex-direction: row;
  shadow-color: #007aff;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.3;
  shadow-radius: 8px;
  elevation: 5;
`;

const ButtonText = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 17px;
  color: white;
  margin-left: 8px;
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

const PickerButton = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  border-radius: 12px;
  padding: 14px 16px;
  border-width: 1.5px;
`;

const PickerButtonContent = styled(View)`
  flex: 1;
  flex-direction: row;
  align-items: center;
`;

const PickerButtonText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
  margin-left: 12px;
`;

const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.6);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  padding-bottom: 34px;
  max-height: 500px;
`;

const ModalHeader = styled(View)`
  padding: 24px 20px 16px;
  border-bottom-width: 1px;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const ModalTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 20px;
`;

const ModalCloseButton = styled(TouchableOpacity)`
  padding: 8px;
  border-radius: 20px;
`;

const ModalCloseText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: #007aff;
`;

const OptionButton = styled(TouchableOpacity)`
  padding: 18px 20px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

const OptionText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

const Divider = styled(View)`
  height: 1px;
  opacity: 0.1;
`;

const ImageSection = styled(View)`
  margin-bottom: 16px;
`;

const ImagePreviewContainer = styled(View)<{ $bgColor: string }>`
  width: 100%;
  height: 200px;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 12px;
  background-color: ${(props) => props.$bgColor};
  justify-content: center;
  align-items: center;
`;

const PreviewImage = styled(Image)`
  width: 100%;
  height: 100%;
`;

const ImagePlaceholder = styled(View)`
  justify-content: center;
  align-items: center;
`;

const ImagePlaceholderText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 14px;
  margin-top: 8px;
  opacity: 0.5;
`;

const ImageButtonRow = styled(View)`
  flex-direction: row;
  gap: 8px;
`;

const ImageButton = styled(TouchableOpacity)`
  flex: 1;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border-radius: 8px;
  border-width: 1.5px;
`;

const ImageButtonText = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-left: 6px;
`;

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
  const [currency, setCurrency] = useState<string>(
    route.params?.currency || "KRW"
  );
  const [category, setCategory] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [billingCycle, setBillingCycle] = useState<string>("monthly");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [billingDate, setBillingDate] = useState<string>("1");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<FileInfo | null>(null);

  // 모달 상태
  const [showCurrencyModal, setShowCurrencyModal] = useState<boolean>(false);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showBillingCycleModal, setShowBillingCycleModal] =
    useState<boolean>(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] =
    useState<boolean>(false);

  // 선택 옵션들
  const currencies = [
    { value: "KRW", label: "원 (KRW)" },
    { value: "USD", label: "달러 (USD)" },
    { value: "EUR", label: "유로 (EUR)" },
    { value: "JPY", label: "엔 (JPY)" },
  ];

  const categories = [
    { value: "streaming", label: "스트리밍" },
    { value: "music", label: "음악" },
    { value: "cloud", label: "클라우드" },
    { value: "productivity", label: "생산성" },
    { value: "shopping", label: "쇼핑" },
    { value: "other", label: "기타" },
  ];

  const billingCycles = [
    { value: "monthly", label: "매월" },
    { value: "yearly", label: "매년" },
    { value: "weekly", label: "매주" },
  ];

  const paymentMethods = [
    { value: "credit_card", label: "신용카드" },
    { value: "debit_card", label: "체크카드" },
    { value: "bank_transfer", label: "계좌이체" },
    { value: "mobile", label: "휴대폰 결제" },
    { value: "other", label: "기타" },
  ];

  // 라벨 가져오기 헬퍼 함수
  const getCurrencyLabel = () =>
    currencies.find((c) => c.value === currency)?.label || "통화 선택";
  const getCategoryLabel = () => {
    if (category === "other" && customCategory) {
      return customCategory;
    }
    return (
      categories.find((c) => c.value === category)?.label || "카테고리 선택"
    );
  };
  const getBillingCycleLabel = () =>
    billingCycles.find((c) => c.value === billingCycle)?.label || "결제 주기";
  const getPaymentMethodLabel = () =>
    paymentMethods.find((p) => p.value === paymentMethod)?.label ||
    "결제 수단 선택";

  // 이미지 선택 함수 (갤러리)
  const pickImage = async () => {
    try {
      // 권한 요청
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("권한 필요", "갤러리 접근 권한이 필요합니다");
        return;
      }

      // 이미지 선택
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images" as any,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedImage(asset.uri);

        // FileInfo 객체 생성
        const fileName = asset.uri.split("/").pop() || "image.jpg";
        const fileType =
          asset.type === "image" ? "image/jpeg" : asset.type || "image/jpeg";

        setImageFile({
          uri: asset.uri,
          name: fileName,
          type: fileType,
        });
      }
    } catch (error) {
      console.error("이미지 선택 오류:", error);
      Alert.alert("오류", "이미지 선택에 실패했습니다");
    }
  };

  // 이미지 제거 함수
  const removeImage = () => {
    setSelectedImage(null);
    setImageFile(null);
  };

  // 유효성 검증 함수
  const validateForm = (): boolean => {
    // 서비스 이름 검증
    if (!serviceName || serviceName.trim() === "") {
      Alert.alert("입력 오류", "서비스 이름을 입력해주세요");
      return false;
    }

    // 요금 검증 - 쉼표 제거 후 숫자로 변환
    const cleanedPrice = price.replace(/[,]/g, "");
    const priceNumber = parseFloat(cleanedPrice);
    if (!price || isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert("입력 오류", "유효한 요금을 입력해주세요");
      return false;
    }

    // 결제일 검증
    const billingDateNum = parseInt(billingDate);
    if (
      !billingDate ||
      isNaN(billingDateNum) ||
      billingDateNum < 1 ||
      billingDateNum > 31
    ) {
      Alert.alert("입력 오류", "유효한 결제일을 입력해주세요 (1-31)");
      return false;
    }

    return true;
  };

  // 저장 핸들러 (Requirements 9.3, 9.4, 9.5, 9.6, 10.1)
  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      let imageUrl: string | undefined = undefined;

      // 이미지가 선택된 경우 업로드 (Requirement 9.3, 9.4)
      if (imageFile) {
        const uploadResult = await uploadImage(imageFile);

        if (!uploadResult.success) {
          // 이미지 업로드 실패 시 오류 표시 (Requirement 9.5)
          Alert.alert(
            "이미지 업로드 실패",
            uploadResult.error || "이미지 업로드에 실패했습니다"
          );
          setIsLoading(false);
          return;
        }

        // Public URL 받기 (Requirement 9.4)
        imageUrl = uploadResult.publicUrl;
      }

      // 쉼표 제거 후 숫자로 변환
      const cleanedPrice = price.replace(/[,]/g, "");

      // 카테고리 값 결정 (기타인 경우 커스텀 카테고리 사용)
      const finalCategory =
        category === "other" && customCategory
          ? customCategory
          : category || undefined;

      // SubscriptionService.createSubscription() 호출 (Requirement 10.1)
      const response = await createSubscription({
        serviceName: serviceName.trim(),
        price: parseFloat(cleanedPrice),
        currency: currency,
        category: finalCategory,
        billingCycle: billingCycle,
        paymentMethod: paymentMethod || undefined,
        paymentDate: parseInt(billingDate),
        imageUrl: imageUrl, // 이미지 URL 포함 (Requirement 9.6)
      });

      if (!response.success) {
        // 오류 상태 처리
        Alert.alert("오류", response.error || "구독 추가에 실패했습니다");
        setIsLoading(false);
        return;
      }

      // 알림 예약 (Requirement 2.1, 2.4)
      // 결제일이 있는 경우만 알림 예약
      if (response.data && response.data.paymentDate) {
        try {
          await notificationService.schedulePaymentNotification(
            response.data.id,
            response.data.serviceName,
            response.data.price,
            response.data.paymentDate
          );
          console.log(
            `[AddSubscription] 구독 ${response.data.id}의 알림 예약 완료`
          );
        } catch (notifError) {
          console.error("[AddSubscription] 알림 예약 실패:", notifError);
          // 알림 예약 실패는 구독 추가를 막지 않음
        }
      }

      // 성공 시 Home 화면으로 네비게이션
      Alert.alert("성공", "구독이 추가되었습니다", [
        {
          text: "확인",
          onPress: () => {
            navigation.navigate("Home");
          },
        },
      ]);
    } catch (error: any) {
      console.error("구독 저장 오류:", error);
      Alert.alert("오류", "구독 추가에 실패했습니다. 다시 시도해주세요");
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
            {/* 기본 정보 섹션 */}
            <SectionCard style={{ backgroundColor: theme.bg }}>
              <SectionTitle style={{ color: theme.text }}>
                기본 정보
              </SectionTitle>

              {/* 이미지 선택 섹션 */}
              <ImageSection>
                <Label style={{ color: theme.text }}>구독 이미지 (선택)</Label>
                <ImagePreviewContainer
                  $bgColor={theme.bg === "#FFFFFF" ? "#F5F5F5" : "#2C2C2E"}
                >
                  {selectedImage ? (
                    <PreviewImage
                      source={{ uri: selectedImage }}
                      resizeMode="cover"
                    />
                  ) : (
                    <ImagePlaceholder>
                      <Ionicons
                        name="image-outline"
                        size={48}
                        color={theme.text + "30"}
                      />
                      <ImagePlaceholderText style={{ color: theme.text }}>
                        이미지를 선택해주세요
                      </ImagePlaceholderText>
                    </ImagePlaceholder>
                  )}
                </ImagePreviewContainer>
                <ImageButtonRow>
                  <ImageButton
                    onPress={pickImage}
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: "#007AFF",
                    }}
                  >
                    <Ionicons name="images-outline" size={18} color="#007AFF" />
                    <ImageButtonText style={{ color: "#007AFF" }}>
                      갤러리
                    </ImageButtonText>
                  </ImageButton>
                  {selectedImage && (
                    <ImageButton
                      onPress={removeImage}
                      style={{
                        backgroundColor: theme.bg,
                        borderColor: "#FF3B30",
                      }}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#FF3B30"
                      />
                      <ImageButtonText style={{ color: "#FF3B30" }}>
                        제거
                      </ImageButtonText>
                    </ImageButton>
                  )}
                </ImageButtonRow>
              </ImageSection>

              {/* 서비스 이름 입력 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>서비스 이름</Label>
                <InputContainer
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <InputIcon>
                    <Ionicons
                      name="apps-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                  </InputIcon>
                  <StyledTextInput
                    value={serviceName}
                    onChangeText={setServiceName}
                    placeholder="Netflix, 유튜브 프리미엄"
                    placeholderTextColor={theme.text + "50"}
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 카테고리 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>카테고리</Label>
                <PickerButton
                  onPress={() => setShowCategoryModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="grid-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText
                      style={{
                        color: category ? theme.text : theme.text + "50",
                      }}
                    >
                      {getCategoryLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>

              {/* 기타 카테고리 입력 */}
              {category === "other" && (
                <InputGroup>
                  <Label style={{ color: theme.text }}>카테고리 이름</Label>
                  <InputContainer
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: "#007AFF40",
                    }}
                  >
                    <InputIcon>
                      <Ionicons
                        name="create-outline"
                        size={20}
                        color="#007AFF"
                      />
                    </InputIcon>
                    <StyledTextInput
                      value={customCategory}
                      onChangeText={setCustomCategory}
                      placeholder="교육, 건강, 게임 등"
                      placeholderTextColor={theme.text + "50"}
                      style={{ color: theme.text }}
                    />
                  </InputContainer>
                </InputGroup>
              )}
            </SectionCard>

            {/* 요금 정보 섹션 */}
            <SectionCard style={{ backgroundColor: theme.bg }}>
              <SectionTitle style={{ color: theme.text }}>
                요금 정보
              </SectionTitle>

              {/* 요금 입력 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>요금</Label>
                <InputContainer
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <InputIcon>
                    <Ionicons
                      name="cash-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                  </InputIcon>
                  <StyledTextInput
                    value={price}
                    onChangeText={setPrice}
                    placeholder="9,900"
                    placeholderTextColor={theme.text + "50"}
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 통화 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>통화</Label>
                <PickerButton
                  onPress={() => setShowCurrencyModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="globe-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText style={{ color: theme.text }}>
                      {getCurrencyLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>
            </SectionCard>

            {/* 결제 정보 섹션 */}
            <SectionCard style={{ backgroundColor: theme.bg }}>
              <SectionTitle style={{ color: theme.text }}>
                결제 정보
              </SectionTitle>

              {/* 결제 주기 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>결제 주기</Label>
                <PickerButton
                  onPress={() => setShowBillingCycleModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText style={{ color: theme.text }}>
                      {getBillingCycleLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>

              {/* 결제일 입력 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>매월 결제일</Label>
                <InputContainer
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <InputIcon>
                    <Ionicons
                      name="today-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                  </InputIcon>
                  <StyledTextInput
                    value={billingDate}
                    onChangeText={setBillingDate}
                    placeholder="15"
                    placeholderTextColor={theme.text + "50"}
                    keyboardType="numeric"
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 결제 수단 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>결제 수단</Label>
                <PickerButton
                  onPress={() => setShowPaymentMethodModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="card-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText
                      style={{
                        color: paymentMethod ? theme.text : theme.text + "50",
                      }}
                    >
                      {getPaymentMethodLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>
            </SectionCard>
          </FormContainer>
        </ContentContainer>

        {/* 저장 버튼 */}
        <ButtonContainer style={{ paddingBottom: insets.bottom }}>
          <SaveButton
            disabled={isLoading}
            onPress={handleSave}
            style={{
              backgroundColor: isLoading ? theme.text + "50" : "#007AFF",
              opacity: isLoading ? 0.6 : 1,
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="white" />
                <ButtonText>구독 추가하기</ButtonText>
              </>
            )}
          </SaveButton>
        </ButtonContainer>
      </KeyboardAvoidingView>

      {/* 로딩 오버레이 */}
      {isLoading && (
        <LoadingOverlay>
          <ActivityIndicator size="large" color="white" />
        </LoadingOverlay>
      )}

      {/* 통화 선택 모달 */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowCurrencyModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>통화 선택</ModalTitle>
              <ModalCloseButton onPress={() => setShowCurrencyModal(false)}>
                <ModalCloseText>닫기</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {currencies.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setCurrency(item.value);
                      setShowCurrencyModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          currency === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {currency === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < currencies.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 카테고리 선택 모달 */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowCategoryModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                카테고리 선택
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowCategoryModal(false)}>
                <ModalCloseText>닫기</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {categories.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setCategory(item.value);
                      setShowCategoryModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          category === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {category === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < categories.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 결제 주기 선택 모달 */}
      <Modal
        visible={showBillingCycleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBillingCycleModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowBillingCycleModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                결제 주기 선택
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowBillingCycleModal(false)}>
                <ModalCloseText>닫기</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {billingCycles.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setBillingCycle(item.value);
                      setShowBillingCycleModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          billingCycle === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {billingCycle === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < billingCycles.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 결제 수단 선택 모달 */}
      <Modal
        visible={showPaymentMethodModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPaymentMethodModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowPaymentMethodModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                결제 수단 선택
              </ModalTitle>
              <ModalCloseButton
                onPress={() => setShowPaymentMethodModal(false)}
              >
                <ModalCloseText>닫기</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {paymentMethods.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setPaymentMethod(item.value);
                      setShowPaymentMethodModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          paymentMethod === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {paymentMethod === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < paymentMethods.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>
    </Container>
  );
}
