import {
  Subscription,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
} from "../types/Subscription";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/storageKeys";

/**
 * 서비스 응답 타입
 */
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * AsyncStorage 키 상수
 */
const STORAGE_KEY = STORAGE_KEYS.SUBSCRIPTIONS;

/**
 * UUID 생성 함수
 */
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
};

/**
 * AsyncStorage에서 모든 구독 목록 가져오기
 */
const getAllSubscriptionsFromStorage = async (): Promise<Subscription[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    if (!data) {
      return [];
    }
    return JSON.parse(data);
  } catch (error) {
    console.error("구독 목록 읽기 실패:", error);
    return [];
  }
};

/**
 * AsyncStorage에 구독 목록 저장
 */
const saveAllSubscriptionsToStorage = async (
  subscriptions: Subscription[],
): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
  } catch (error) {
    console.error("구독 목록 저장 실패:", error);
    throw error;
  }
};

/**
 * 구독 정보 생성
 * @param data 생성할 구독 정보
 * @returns 생성된 구독 정보
 */
export const createSubscription = async (
  data: CreateSubscriptionInput,
): Promise<ServiceResponse<Subscription>> => {
  try {
    const subscriptions = await getAllSubscriptionsFromStorage();

    const now = new Date().toISOString();
    const newSubscription: Subscription = {
      id: generateId(),
      userId: "local-user", // 로컬 사용자 ID
      serviceName: data.serviceName,
      category: data.category,
      price: data.price,
      currency: data.currency,
      billingCycle: data.billingCycle,
      paymentDate: data.paymentDate,
      paymentMethod: data.paymentMethod,
      imageUrl: data.imageUrl,
      color: data.color,
      icon: data.icon,
      createdAt: now,
      updatedAt: now,
    };

    subscriptions.unshift(newSubscription); // 최신 항목을 앞에 추가
    await saveAllSubscriptionsToStorage(subscriptions);

    return {
      success: true,
      data: newSubscription,
    };
  } catch (error) {
    console.error("구독 생성 예외:", error);
    return {
      success: false,
      error: "구독 생성에 실패했습니다",
    };
  }
};

/**
 * 모든 구독 정보 조회
 * @param _forceRefresh 사용하지 않음 (호환성 유지)
 * @returns 구독 정보 배열
 */
export const getSubscriptions = async (
  _forceRefresh: boolean = false,
): Promise<ServiceResponse<Subscription[]>> => {
  try {
    const subscriptions = await getAllSubscriptionsFromStorage();

    return {
      success: true,
      data: subscriptions,
    };
  } catch (error) {
    console.error("구독 조회 예외:", error);
    return {
      success: false,
      error: "구독 목록을 불러오는데 실패했습니다",
    };
  }
};

/**
 * 특정 구독 정보 조회
 * @param id 조회할 구독 ID
 * @returns 구독 정보
 */
export const getSubscriptionById = async (
  id: string,
): Promise<ServiceResponse<Subscription>> => {
  try {
    const subscriptions = await getAllSubscriptionsFromStorage();
    const subscription = subscriptions.find((sub) => sub.id === id);

    if (!subscription) {
      return {
        success: false,
        error: "요청한 구독을 찾을 수 없습니다",
      };
    }

    return {
      success: true,
      data: subscription,
    };
  } catch (error) {
    console.error("구독 조회 예외:", error);
    return {
      success: false,
      error: "구독 정보를 불러오는데 실패했습니다",
    };
  }
};

/**
 * 구독 정보 수정
 * @param id 수정할 구독 ID
 * @param data 수정할 데이터
 * @returns 수정된 구독 정보
 */
export const updateSubscription = async (
  id: string,
  data: UpdateSubscriptionInput,
): Promise<ServiceResponse<Subscription>> => {
  try {
    const subscriptions = await getAllSubscriptionsFromStorage();
    const index = subscriptions.findIndex((sub) => sub.id === id);

    if (index === -1) {
      return {
        success: false,
        error: "요청한 구독을 찾을 수 없습니다",
      };
    }

    const updatedSubscription: Subscription = {
      ...subscriptions[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    subscriptions[index] = updatedSubscription;
    await saveAllSubscriptionsToStorage(subscriptions);

    return {
      success: true,
      data: updatedSubscription,
    };
  } catch (error) {
    console.error("구독 수정 예외:", error);
    return {
      success: false,
      error: "구독 수정에 실패했습니다",
    };
  }
};

/**
 * 구독 정보 삭제
 * @param id 삭제할 구독 ID
 * @returns 삭제 성공 여부
 */
export const deleteSubscription = async (
  id: string,
): Promise<ServiceResponse<void>> => {
  try {
    const subscriptions = await getAllSubscriptionsFromStorage();
    const filteredSubscriptions = subscriptions.filter((sub) => sub.id !== id);

    if (filteredSubscriptions.length === subscriptions.length) {
      return {
        success: false,
        error: "요청한 구독을 찾을 수 없습니다",
      };
    }

    await saveAllSubscriptionsToStorage(filteredSubscriptions);

    return {
      success: true,
    };
  } catch (error) {
    console.error("구독 삭제 예외:", error);
    return {
      success: false,
      error: "구독 삭제에 실패했습니다",
    };
  }
};
