import React, { createContext, ReactNode, useContext, useState } from "react";
import Toast, { ToastType } from "../components/Toast";

/**
 * Toast Context 타입 정의
 */
interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  showSuccess: (message: string, duration?: number) => void;
  showError: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  hideToast: () => void;
}

/**
 * Toast 상태 인터페이스
 */
interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
  duration: number;
}

interface ToastProviderProps {
  children: ReactNode;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/**
 * ToastProvider 컴포넌트
 * 앱 전역에서 Toast 메시지를 표시할 수 있도록 하는 Provider
 *
 * Requirements: 2.6, 3.3, 10.5
 */
export default function ToastProvider({ children }: ToastProviderProps) {
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    message: "",
    type: "info",
    duration: 3000,
  });

  /**
   * Toast 표시
   */
  const showToast = (
    message: string,
    type: ToastType = "info",
    duration: number = 3000
  ) => {
    setToast({
      visible: true,
      message,
      type,
      duration,
    });
  };

  /**
   * 성공 Toast 표시
   */
  const showSuccess = (message: string, duration: number = 3000) => {
    showToast(message, "success", duration);
  };

  /**
   * 에러 Toast 표시
   */
  const showError = (message: string, duration: number = 3000) => {
    showToast(message, "error", duration);
  };

  /**
   * 정보 Toast 표시
   */
  const showInfo = (message: string, duration: number = 3000) => {
    showToast(message, "info", duration);
  };

  /**
   * 경고 Toast 표시
   */
  const showWarning = (message: string, duration: number = 3000) => {
    showToast(message, "warning", duration);
  };

  /**
   * Toast 숨김
   */
  const hideToast = () => {
    setToast((prev) => ({
      ...prev,
      visible: false,
    }));
  };

  const contextValue: ToastContextType = {
    showToast,
    showSuccess,
    showError,
    showInfo,
    showWarning,
    hideToast,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={hideToast}
        duration={toast.duration}
      />
    </ToastContext.Provider>
  );
}

/**
 * Toast Context를 사용하기 위한 커스텀 훅
 */
export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
