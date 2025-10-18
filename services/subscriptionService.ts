import { supabase } from "../utils/supabase";
import {
  Subscription,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
} from "../types/Subscription";

/**
 * 서비스 응답 타입
 */
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * 에러 메시지 매핑
 */
const ERROR_MESSAGES: Record<string, string> = {
  permission_denied: "접근 권한이 없습니다",
  not_found: "요청한 데이터를 찾을 수 없습니다",
  timeout: "요청 시간이 초과되었습니다. 다시 시도해주세요",
  network_error: "네트워크 연결을 확인해주세요",
  unknown_error: "작업에 실패했습니다. 다시 시도해주세요",
};

/**
 * Supabase 에러를 한국어 메시지로 변환
 */
const handleError = (error: any): string => {
  // Supabase 에러 코드 매핑
  if (error?.code) {
    return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unknown_error;
  }

  // 네트워크 에러
  if (
    error?.message?.includes("network") ||
    error?.message?.includes("fetch")
  ) {
    return ERROR_MESSAGES.network_error;
  }

  // 권한 에러
  if (
    error?.message?.includes("permission") ||
    error?.message?.includes("policy")
  ) {
    return ERROR_MESSAGES.permission_denied;
  }

  // 기본 에러 메시지
  return ERROR_MESSAGES.unknown_error;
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
      price: subscription.price,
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
    console.error("구독 생성 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 현재 사용자의 모든 구독 정보 조회 (Requirement 10.2)
 * @returns 구독 정보 배열
 */
export const getSubscriptions = async (): Promise<
  ServiceResponse<Subscription[]>
> => {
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

    // user_id로 필터링하여 구독 정보 조회 (RLS 정책에 의해 자동으로 필터링됨)
    const { data: subscriptions, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("구독 조회 에러:", error);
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
        price: sub.price,
        currency: sub.currency,
        billingCycle: sub.billing_cycle,
        paymentDate: sub.payment_date,
        paymentMethod: sub.payment_method,
        imageUrl: sub.image_url,
        createdAt: sub.created_at,
        updatedAt: sub.updated_at,
      })
    );

    return {
      success: true,
      data: formattedSubscriptions,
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
        error: ERROR_MESSAGES.not_found,
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedSubscription: Subscription = {
      id: subscription.id,
      userId: subscription.user_id,
      serviceName: subscription.service_name,
      category: subscription.category,
      price: subscription.price,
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
