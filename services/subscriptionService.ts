import { supabase } from "../utils/supabase";
import {
  Subscription,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
} from "../types/Subscription";
import { handleError } from "../utils/errorHandler";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * 서비스 응답 타입
 */
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * 캐시 키 상수
 */
const CACHE_KEY = "@subhub_subscriptions_cache";
const CACHE_TIMESTAMP_KEY = "@subhub_subscriptions_cache_timestamp";
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5분

/**
 * 구독 목록을 캐시에 저장
 * @param subscriptions 저장할 구독 목록
 */
const saveToCache = async (subscriptions: Subscription[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(subscriptions));
    await AsyncStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
  } catch (error) {
    console.error("캐시 저장 실패:", error);
  }
};

/**
 * 캐시에서 구독 목록 가져오기
 * @returns 캐시된 구독 목록 또는 null
 */
const getFromCache = async (): Promise<Subscription[] | null> => {
  try {
    const cachedData = await AsyncStorage.getItem(CACHE_KEY);
    const timestamp = await AsyncStorage.getItem(CACHE_TIMESTAMP_KEY);

    if (!cachedData || !timestamp) {
      return null;
    }

    // 캐시 만료 확인
    const cacheAge = Date.now() - parseInt(timestamp, 10);
    if (cacheAge > CACHE_EXPIRY_MS) {
      console.log("캐시 만료됨");
      return null;
    }

    return JSON.parse(cachedData);
  } catch (error) {
    console.error("캐시 읽기 실패:", error);
    return null;
  }
};

/**
 * 캐시 삭제
 */
const clearCache = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
    await AsyncStorage.removeItem(CACHE_TIMESTAMP_KEY);
  } catch (error) {
    console.error("캐시 삭제 실패:", error);
  }
};

/**
 * 구독 정보 생성 (Requirement 10.1)
 * @param data 생성할 구독 정보
 * @returns 생성된 구독 정보
 */
export const createSubscription = async (
  data: CreateSubscriptionInput
): Promise<ServiceResponse<Subscription>> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // subscriptions 테이블에 레코드 생성
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .insert({
        user_id: user.id,
        service_name: data.serviceName,
        category: data.category,
        price: data.price,
        currency: data.currency,
        billing_cycle: data.billingCycle,
        payment_date: data.paymentDate,
        payment_method: data.paymentMethod,
        image_url: data.imageUrl,
      })
      .select()
      .single();

    if (error) {
      console.error("구독 생성 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedSubscription: Subscription = {
      id: subscription.id,
      userId: subscription.user_id,
      serviceName: subscription.service_name,
      category: subscription.category,
      price:
        typeof subscription.price === "string"
          ? parseFloat(subscription.price)
          : subscription.price,
      currency: subscription.currency,
      billingCycle: subscription.billing_cycle,
      paymentDate: subscription.payment_date,
      paymentMethod: subscription.payment_method,
      imageUrl: subscription.image_url,
      createdAt: subscription.created_at,
      updatedAt: subscription.updated_at,
    };

    // 캐시 무효화 (새 구독이 추가되었으므로)
    await clearCache();

    return {
      success: true,
      data: formattedSubscription,
    };
  } catch (error) {
    console.error("구독 생성 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 현재 사용자의 모든 구독 정보 조회 (Requirement 10.2)
 * @param forceRefresh 캐시를 무시하고 서버에서 새로 가져올지 여부
 * @returns 구독 정보 배열
 */
export const getSubscriptions = async (
  forceRefresh: boolean = false
): Promise<ServiceResponse<Subscription[]>> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // 강제 새로고침이 아닌 경우 캐시 확인
    if (!forceRefresh) {
      const cachedData = await getFromCache();
      if (cachedData) {
        console.log("캐시에서 구독 목록 로드");
        return {
          success: true,
          data: cachedData,
        };
      }
    }

    // user_id로 필터링하여 구독 정보 조회 (RLS 정책에 의해 자동으로 필터링됨)
    const { data: subscriptions, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("구독 조회 에러:", error);

      // 네트워크 에러인 경우 캐시된 데이터 반환 시도
      if (
        error.message?.includes("network") ||
        error.message?.includes("fetch")
      ) {
        const cachedData = await getFromCache();
        if (cachedData) {
          console.log("오프라인 모드: 캐시에서 구독 목록 로드");
          return {
            success: true,
            data: cachedData,
          };
        }
      }

      return {
        success: false,
        error: handleError(error),
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedSubscriptions: Subscription[] = (subscriptions || []).map(
      (sub) => ({
        id: sub.id,
        userId: sub.user_id,
        serviceName: sub.service_name,
        category: sub.category,
        price:
          typeof sub.price === "string" ? parseFloat(sub.price) : sub.price,
        currency: sub.currency,
        billingCycle: sub.billing_cycle,
        paymentDate: sub.payment_date,
        paymentMethod: sub.payment_method,
        imageUrl: sub.image_url,
        createdAt: sub.created_at,
        updatedAt: sub.updated_at,
      })
    );

    // 캐시에 저장
    await saveToCache(formattedSubscriptions);
    console.log("서버에서 구독 목록 로드 및 캐시 저장");

    return {
      success: true,
      data: formattedSubscriptions,
    };
  } catch (error) {
    console.error("구독 조회 예외:", error);

    // 예외 발생 시에도 캐시된 데이터 반환 시도
    const cachedData = await getFromCache();
    if (cachedData) {
      console.log("예외 발생: 캐시에서 구독 목록 로드");
      return {
        success: true,
        data: cachedData,
      };
    }

    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 특정 구독 정보 조회 (Requirement 1.1, 3.4)
 * @param id 조회할 구독 ID
 * @returns 구독 정보
 */
export const getSubscriptionById = async (
  id: string
): Promise<ServiceResponse<Subscription>> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // user_id와 id로 필터링하여 구독 정보 조회 (RLS 정책에 의해 본인 구독만 조회 가능)
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error) {
      console.error("구독 조회 에러:", error);

      // 권한 오류 처리
      if (
        error.code === "PGRST116" ||
        error.message?.includes("Row not found")
      ) {
        return {
          success: false,
          error: "요청한 구독을 찾을 수 없거나 접근 권한이 없습니다",
        };
      }

      return {
        success: false,
        error: handleError(error),
      };
    }

    if (!subscription) {
      return {
        success: false,
        error: "요청한 구독을 찾을 수 없습니다",
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedSubscription: Subscription = {
      id: subscription.id,
      userId: subscription.user_id,
      serviceName: subscription.service_name,
      category: subscription.category,
      price:
        typeof subscription.price === "string"
          ? parseFloat(subscription.price)
          : subscription.price,
      currency: subscription.currency,
      billingCycle: subscription.billing_cycle,
      paymentDate: subscription.payment_date,
      paymentMethod: subscription.payment_method,
      imageUrl: subscription.image_url,
      createdAt: subscription.created_at,
      updatedAt: subscription.updated_at,
    };

    return {
      success: true,
      data: formattedSubscription,
    };
  } catch (error) {
    console.error("구독 조회 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 구독 정보 수정 (Requirement 10.3)
 * @param id 수정할 구독 ID
 * @param data 수정할 데이터
 * @returns 수정된 구독 정보
 */
export const updateSubscription = async (
  id: string,
  data: UpdateSubscriptionInput
): Promise<ServiceResponse<Subscription>> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // 업데이트할 데이터 준비 (snake_case로 변환)
    const updateData: any = {};
    if (data.serviceName !== undefined)
      updateData.service_name = data.serviceName;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.currency !== undefined) updateData.currency = data.currency;
    if (data.billingCycle !== undefined)
      updateData.billing_cycle = data.billingCycle;
    if (data.paymentDate !== undefined)
      updateData.payment_date = data.paymentDate;
    if (data.paymentMethod !== undefined)
      updateData.payment_method = data.paymentMethod;
    if (data.imageUrl !== undefined) updateData.image_url = data.imageUrl;

    // updated_at 자동 갱신
    updateData.updated_at = new Date().toISOString();

    // subscriptions 테이블 업데이트 (RLS 정책에 의해 본인 데이터만 수정 가능)
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      console.error("구독 수정 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    if (!subscription) {
      return {
        success: false,
        error: "요청한 데이터를 찾을 수 없습니다",
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedSubscription: Subscription = {
      id: subscription.id,
      userId: subscription.user_id,
      serviceName: subscription.service_name,
      category: subscription.category,
      price:
        typeof subscription.price === "string"
          ? parseFloat(subscription.price)
          : subscription.price,
      currency: subscription.currency,
      billingCycle: subscription.billing_cycle,
      paymentDate: subscription.payment_date,
      paymentMethod: subscription.payment_method,
      imageUrl: subscription.image_url,
      createdAt: subscription.created_at,
      updatedAt: subscription.updated_at,
    };

    // 캐시 무효화 (구독이 수정되었으므로)
    await clearCache();

    return {
      success: true,
      data: formattedSubscription,
    };
  } catch (error) {
    console.error("구독 수정 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 구독 정보 삭제 (Requirement 10.4)
 * @param id 삭제할 구독 ID
 * @returns 삭제 성공 여부
 */
export const deleteSubscription = async (
  id: string
): Promise<ServiceResponse<void>> => {
  try {
    // 현재 사용자 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "로그인이 필요합니다",
      };
    }

    // subscriptions 테이블에서 삭제 (RLS 정책에 의해 본인 데이터만 삭제 가능)
    const { error } = await supabase
      .from("subscriptions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("구독 삭제 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    // 캐시 무효화 (구독이 삭제되었으므로)
    await clearCache();

    return {
      success: true,
    };
  } catch (error) {
    console.error("구독 삭제 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};
