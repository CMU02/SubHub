import {
  createSubscription,
  getSubscriptions,
  getSubscriptionById,
  updateSubscription,
  deleteSubscription,
} from "../services/subscriptionService";
import { supabase } from "../utils/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Supabase 모킹
jest.mock("../utils/supabase", () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));

// AsyncStorage 모킹
jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));

// ErrorHandler 모킹
jest.mock("../utils/errorHandler", () => ({
  handleError: jest.fn((error) => error.message || "알 수 없는 오류"),
}));

describe("SubscriptionService", () => {
  const mockUser = { id: "test-user-id", email: "test@example.com" };
  const mockSubscription = {
    id: "sub-1",
    user_id: "test-user-id",
    service_name: "Netflix",
    category: "Entertainment",
    price: 14000,
    currency: "KRW",
    billing_cycle: "monthly",
    payment_date: 15,
    payment_method: "Credit Card",
    image_url: "https://example.com/image.jpg",
    created_at: "2025-10-18T00:00:00Z",
    updated_at: "2025-10-18T00:00:00Z",
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // 기본 사용자 인증 모킹
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: mockUser },
    });

    // AsyncStorage 기본 모킹
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  describe("createSubscription", () => {
    it("구독 정보 생성 성공", async () => {
      const mockInsert = jest.fn().mockReturnThis();
      const mockSelect = jest.fn().mockReturnThis();
      const mockSingle = jest.fn().mockResolvedValue({
        data: mockSubscription,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        insert: mockInsert,
        select: mockSelect,
        single: mockSingle,
      });

      mockInsert.mockReturnValue({
        select: mockSelect,
      });

      mockSelect.mockReturnValue({
        single: mockSingle,
      });

      const result = await createSubscription({
        serviceName: "Netflix",
        category: "Entertainment",
        price: 14000,
        currency: "KRW",
        billingCycle: "monthly",
        paymentDate: 15,
        paymentMethod: "Credit Card",
        imageUrl: "https://example.com/image.jpg",
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.serviceName).toBe("Netflix");
      expect(supabase.from).toHaveBeenCalledWith("subscriptions");
    });

    it("로그인하지 않은 경우 실패", async () => {
      (supabase.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user: null },
      });

      const result = await createSubscription({
        serviceName: "Netflix",
        price: 14000,
        currency: "KRW",
        billingCycle: "monthly",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("로그인이 필요합니다");
    });
  });

  describe("getSubscriptions", () => {
    it("구독 목록 조회 성공", async () => {
      const mockSelect = jest.fn().mockReturnThis();
      const mockEq = jest.fn().mockReturnThis();
      const mockOrder = jest.fn().mockResolvedValue({
        data: [mockSubscription],
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      mockSelect.mockReturnValue({
        eq: mockEq,
      });

      mockEq.mockReturnValue({
        order: mockOrder,
      });

      const result = await getSubscriptions(true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBe(1);
      expect(result.data?.[0].serviceName).toBe("Netflix");
    });

    it("캐시에서 구독 목록 로드", async () => {
      const cachedData = JSON.stringify([
        {
          id: "sub-1",
          userId: "test-user-id",
          serviceName: "Netflix",
          price: 14000,
          currency: "KRW",
          billingCycle: "monthly",
        },
      ]);

      (AsyncStorage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === "@subhub_subscriptions_cache") return cachedData;
        if (key === "@subhub_subscriptions_cache_timestamp")
          return Date.now().toString();
        return null;
      });

      const result = await getSubscriptions(false);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(supabase.from).not.toHaveBeenCalled();
    });
  });

  describe("getSubscriptionById", () => {
    it("특정 구독 정보 조회 성공", async () => {
      const mockSingle = jest.fn().mockResolvedValue({
        data: mockSubscription,
        error: null,
      });

      const mockEq2 = jest.fn().mockReturnValue({
        single: mockSingle,
      });

      const mockEq1 = jest.fn().mockReturnValue({
        eq: mockEq2,
      });

      const mockSelect = jest.fn().mockReturnValue({
        eq: mockEq1,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await getSubscriptionById("sub-1");

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.id).toBe("sub-1");
      expect(result.data?.serviceName).toBe("Netflix");
      expect(supabase.from).toHaveBeenCalledWith("subscriptions");
    });

    it("존재하지 않는 구독 조회 시 실패", async () => {
      const mockSingle = jest.fn().mockResolvedValue({
        data: null,
        error: { code: "PGRST116", message: "Row not found" },
      });

      const mockEq2 = jest.fn().mockReturnValue({
        single: mockSingle,
      });

      const mockEq1 = jest.fn().mockReturnValue({
        eq: mockEq2,
      });

      const mockSelect = jest.fn().mockReturnValue({
        eq: mockEq1,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await getSubscriptionById("non-existent-id");

      expect(result.success).toBe(false);
      expect(result.error).toContain("찾을 수 없거나 접근 권한이 없습니다");
    });

    it("로그인하지 않은 경우 실패", async () => {
      (supabase.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user: null },
      });

      const result = await getSubscriptionById("sub-1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("로그인이 필요합니다");
    });
  });

  describe("updateSubscription", () => {
    it("구독 정보 수정 성공", async () => {
      const updatedSubscription = {
        ...mockSubscription,
        price: 15000,
      };

      const mockSingle = jest.fn().mockResolvedValue({
        data: updatedSubscription,
        error: null,
      });

      const mockSelect = jest.fn().mockReturnValue({
        single: mockSingle,
      });

      const mockEq2 = jest.fn().mockReturnValue({
        select: mockSelect,
      });

      const mockEq1 = jest.fn().mockReturnValue({
        eq: mockEq2,
      });

      const mockUpdate = jest.fn().mockReturnValue({
        eq: mockEq1,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        update: mockUpdate,
      });

      const result = await updateSubscription("sub-1", { price: 15000 });

      expect(result.success).toBe(true);
      expect(result.data?.price).toBe(15000);
    });
  });

  describe("deleteSubscription", () => {
    it("구독 정보 삭제 성공", async () => {
      const mockDelete = jest.fn().mockReturnThis();
      const mockEq = jest.fn().mockResolvedValue({
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        delete: mockDelete,
      });

      mockDelete.mockReturnValue({
        eq: mockEq,
      });

      mockEq.mockReturnValue({
        eq: mockEq,
      });

      const result = await deleteSubscription("sub-1");

      expect(result.success).toBe(true);
      expect(supabase.from).toHaveBeenCalledWith("subscriptions");
    });
  });
});
