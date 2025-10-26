import { View, FlatList, TouchableOpacity, Text, Alert } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../context/ThemeProvider";
import { useNotification } from "../context/NotificationProvider";
import NotificationCard from "../components/notification/NotificationCard";
import EmptyState from "../components/EmptyState";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const Header = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom-width: 1px;
  border-bottom-color: #e0e0e0;
`;

const HeaderTitle = styled(Text)`
  font-size: 20px;
  font-family: Paperlogy-Bold;
  color: #333;
`;

const HeaderActions = styled(View)`
  flex-direction: row;
  gap: 12px;
`;

const ActionButton = styled(TouchableOpacity)`
  padding: 8px;
`;

const ActionText = styled(Text)`
  font-size: 14px;
  font-family: Paperlogy-Medium;
  color: #4a90e2;
`;

const SectionHeader = styled(View)`
  padding: 12px 16px;
  background-color: #f5f5f5;
`;

const SectionTitle = styled(Text)`
  font-size: 14px;
  font-family: Paperlogy-SemiBold;
  color: #666;
`;

// Component
export default function NotificationList() {
  const theme = useColors();
  const insets = useSafeAreaInsets();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
    isLoading,
  } = useNotification();

  // 읽지 않은 알림과 읽은 알림 분리
  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const readNotifications = notifications.filter((n) => n.isRead);

  // 알림 탭 핸들러
  const handleNotificationPress = async (notificationId: string) => {
    try {
      await markAsRead(notificationId);
    } catch (error) {
      console.error("알림 읽음 처리 실패:", error);
    }
  };

  // 알림 삭제 핸들러
  const handleNotificationDelete = async (notificationId: string) => {
    try {
      await deleteNotification(notificationId);
    } catch (error) {
      console.error("알림 삭제 실패:", error);
      Alert.alert("오류", "알림 삭제에 실패했습니다.");
    }
  };

  // 모두 읽음 핸들러
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead();
    } catch (error) {
      console.error("모두 읽음 처리 실패:", error);
      Alert.alert("오류", "모두 읽음 처리에 실패했습니다.");
    }
  };

  // 모두 삭제 핸들러
  const handleDeleteAll = () => {
    if (notifications.length === 0) {
      return;
    }

    Alert.alert("모든 알림 삭제", "모든 알림을 삭제하시겠습니까?", [
      {
        text: "취소",
        style: "cancel",
      },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAllNotifications();
          } catch (error) {
            console.error("모든 알림 삭제 실패:", error);
            Alert.alert("오류", "알림 삭제에 실패했습니다.");
          }
        },
      },
    ]);
  };

  // 빈 상태
  if (!isLoading && notifications.length === 0) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header>
          <HeaderTitle>알림</HeaderTitle>
        </Header>
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Ionicons name="notifications-outline" size={64} color="#ccc" />
          <Text
            style={{
              marginTop: 16,
              fontSize: 16,
              fontFamily: "Paperlogy-Regular",
              color: "#999",
            }}
          >
            아직 받은 알림이 없습니다
          </Text>
        </View>
      </Container>
    );
  }

  // 섹션 데이터 생성
  const sections: Array<{
    title: string;
    data: typeof notifications;
  }> = [];

  if (unreadNotifications.length > 0) {
    sections.push({
      title: `읽지 않음 (${unreadNotifications.length})`,
      data: unreadNotifications,
    });
  }

  if (readNotifications.length > 0) {
    sections.push({
      title: "읽음",
      data: readNotifications,
    });
  }

  // 플랫 데이터 생성 (섹션 헤더 포함)
  const flatData: Array<
    | { type: "header"; title: string }
    | { type: "item"; notification: (typeof notifications)[0] }
  > = [];

  sections.forEach((section) => {
    flatData.push({ type: "header", title: section.title });
    section.data.forEach((notification) => {
      flatData.push({ type: "item", notification });
    });
  });

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header>
        <HeaderTitle>알림</HeaderTitle>
        <HeaderActions>
          <ActionButton onPress={handleMarkAllAsRead}>
            <ActionText>모두 읽음</ActionText>
          </ActionButton>
          <ActionButton onPress={handleDeleteAll}>
            <ActionText style={{ color: "#ff6b6b" }}>모두 삭제</ActionText>
          </ActionButton>
        </HeaderActions>
      </Header>
      <FlatList
        data={flatData}
        keyExtractor={(item, index) =>
          item.type === "header"
            ? `header-${index}`
            : `item-${item.notification.id}`
        }
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <SectionHeader>
                <SectionTitle>{item.title}</SectionTitle>
              </SectionHeader>
            );
          } else {
            return (
              <NotificationCard
                notification={item.notification}
                onPress={() => handleNotificationPress(item.notification.id)}
                onDelete={() => handleNotificationDelete(item.notification.id)}
              />
            );
          }
        }}
        contentContainerStyle={{
          paddingBottom: insets.bottom,
        }}
      />
    </Container>
  );
}
