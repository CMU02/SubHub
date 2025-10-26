import React, { useState } from "react";
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
} from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { useNotification } from "../../context/NotificationProvider";

// Styled Components
const Container = styled(View)`
  margin-top: 20px;
`;

const SectionTitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: 12px;
  opacity: 0.6;
`;

const SettingItem = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 8px;
`;

const SettingInfo = styled(View)`
  flex: 1;
  margin-right: 12px;
`;

const SettingLabel = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
  margin-bottom: 4px;
`;

const SettingDescription = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  opacity: 0.6;
`;

const PermissionWarning = styled(View)`
  flex-direction: row;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 12px;
  gap: 8px;
`;

const WarningText = styled(Text)`
  flex: 1;
  font-size: 14px;
  font-family: "Paperlogy-Regular";
`;

const SettingsButton = styled(TouchableOpacity)`
  padding: 8px 16px;
  border-radius: 8px;
  margin-top: 8px;
`;

const SettingsButtonText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Medium";
  text-align: center;
`;

const TimePickerButton = styled(TouchableOpacity)`
  padding: 8px 16px;
  border-radius: 8px;
  min-width: 80px;
`;

const TimeText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
  text-align: center;
`;

const DaysPickerButton = styled(TouchableOpacity)`
  padding: 8px 16px;
  border-radius: 8px;
  min-width: 100px;
`;

const DaysText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
  text-align: center;
`;

export default function NotificationSettings() {
  const theme = useColors();
  const {
    isEnabled,
    hasPermission,
    settings,
    toggleNotifications,
    setNotificationTime,
    setDaysBeforePayment,
    requestPermissions,
    rescheduleAllNotifications,
  } = useNotification();

  // 알림 토글 핸들러
  const handleToggleNotifications = async () => {
    try {
      // 알림을 활성화하려는 경우 권한 확인
      if (!isEnabled && !hasPermission) {
        const granted = await requestPermissions();
        if (!granted) {
          Alert.alert(
            "권한 필요",
            "알림을 받으려면 알림 권한이 필요합니다. 설정에서 권한을 허용해주세요.",
            [
              { text: "취소", style: "cancel" },
              {
                text: "설정으로 이동",
                onPress: () => {
                  if (Platform.OS === "ios") {
                    Linking.openURL("app-settings:");
                  } else {
                    Linking.openSettings();
                  }
                },
              },
            ]
          );
          return;
        }
      }

      await toggleNotifications();
    } catch (error) {
      console.error("알림 토글 실패:", error);
      Alert.alert("오류", "알림 설정 변경에 실패했습니다.");
    }
  };

  // 알림 시간 선택 핸들러
  const handleSelectTime = () => {
    // 시간 선택 옵션 생성 (0-23시)
    const timeOptions = Array.from({ length: 24 }, (_, i) => ({
      text: `${i}시`,
      onPress: async () => {
        try {
          await setNotificationTime(i);
          Alert.alert("완료", `알림 시간이 ${i}시로 설정되었습니다.`);
        } catch (error) {
          console.error("알림 시간 설정 실패:", error);
          Alert.alert("오류", "알림 시간 설정에 실패했습니다.");
        }
      },
    }));

    Alert.alert(
      "알림 시간 선택",
      "알림을 받을 시간을 선택하세요",
      [...timeOptions, { text: "취소", style: "cancel" }],
      { cancelable: true }
    );
  };

  // 알림 전송 시점 선택 핸들러
  const handleSelectDays = () => {
    // 1-7일 전 옵션 생성
    const daysOptions = Array.from({ length: 7 }, (_, i) => ({
      text: `${i + 1}일 전`,
      onPress: async () => {
        try {
          await setDaysBeforePayment(i + 1);
          Alert.alert("완료", `결제일 ${i + 1}일 전에 알림을 받습니다.`);
        } catch (error) {
          console.error("알림 전송 시점 설정 실패:", error);
          Alert.alert("오류", "알림 전송 시점 설정에 실패했습니다.");
        }
      },
    }));

    Alert.alert(
      "알림 전송 시점 선택",
      "결제일 며칠 전에 알림을 받으시겠습니까?",
      [...daysOptions, { text: "취소", style: "cancel" }],
      { cancelable: true }
    );
  };

  // 설정 앱으로 이동
  const openSettings = () => {
    if (Platform.OS === "ios") {
      Linking.openURL("app-settings:");
    } else {
      Linking.openSettings();
    }
  };

  return (
    <Container>
      <SectionTitle style={{ color: theme.textSecondary }}>알림</SectionTitle>

      {/* 권한 경고 메시지 */}
      {!hasPermission && (
        <PermissionWarning
          style={{
            backgroundColor: theme.error + "20",
            borderColor: theme.error,
            borderWidth: 1,
          }}
        >
          <Ionicons name="warning-outline" size={20} color={theme.error} />
          <WarningText style={{ color: theme.error }}>
            알림 권한이 없습니다. 설정에서 권한을 허용해주세요.
          </WarningText>
        </PermissionWarning>
      )}

      {!hasPermission && (
        <SettingsButton
          style={{ backgroundColor: theme.primary }}
          onPress={openSettings}
        >
          <SettingsButtonText style={{ color: "#FFFFFF" }}>
            설정으로 이동
          </SettingsButtonText>
        </SettingsButton>
      )}

      {/* 알림 활성화/비활성화 토글 */}
      <SettingItem style={{ backgroundColor: theme.surface }}>
        <SettingInfo>
          <SettingLabel style={{ color: theme.text }}>알림 활성화</SettingLabel>
          <SettingDescription style={{ color: theme.textSecondary }}>
            구독 결제일 알림을 받습니다
          </SettingDescription>
        </SettingInfo>
        <Switch
          value={isEnabled}
          onValueChange={handleToggleNotifications}
          trackColor={{ false: theme.border, true: theme.primary + "80" }}
          thumbColor={isEnabled ? theme.primary : theme.textSecondary}
        />
      </SettingItem>

      {/* 알림 시간 선택 */}
      {isEnabled && (
        <SettingItem style={{ backgroundColor: theme.surface }}>
          <SettingInfo>
            <SettingLabel style={{ color: theme.text }}>알림 시간</SettingLabel>
            <SettingDescription style={{ color: theme.textSecondary }}>
              알림을 받을 시간을 설정합니다
            </SettingDescription>
          </SettingInfo>
          <TimePickerButton
            style={{ backgroundColor: theme.primary + "20" }}
            onPress={handleSelectTime}
          >
            <TimeText style={{ color: theme.primary }}>
              {settings.notificationTime}시
            </TimeText>
          </TimePickerButton>
        </SettingItem>
      )}

      {/* 알림 전송 시점 선택 */}
      {isEnabled && (
        <SettingItem style={{ backgroundColor: theme.surface }}>
          <SettingInfo>
            <SettingLabel style={{ color: theme.text }}>
              알림 전송 시점
            </SettingLabel>
            <SettingDescription style={{ color: theme.textSecondary }}>
              결제일 며칠 전에 알림을 받을지 설정합니다
            </SettingDescription>
          </SettingInfo>
          <DaysPickerButton
            style={{ backgroundColor: theme.primary + "20" }}
            onPress={handleSelectDays}
          >
            <DaysText style={{ color: theme.primary }}>
              {settings.daysBeforePayment}일 전
            </DaysText>
          </DaysPickerButton>
        </SettingItem>
      )}

      {/* 권한 상태 표시 */}
      <SettingItem style={{ backgroundColor: theme.surface }}>
        <SettingInfo>
          <SettingLabel style={{ color: theme.text }}>권한 상태</SettingLabel>
          <SettingDescription style={{ color: theme.textSecondary }}>
            {hasPermission
              ? "알림 권한이 허용되었습니다"
              : "알림 권한이 거부되었습니다"}
          </SettingDescription>
        </SettingInfo>
        <Ionicons
          name={hasPermission ? "checkmark-circle" : "close-circle"}
          size={24}
          color={hasPermission ? theme.success : theme.error}
        />
      </SettingItem>
    </Container>
  );
}
