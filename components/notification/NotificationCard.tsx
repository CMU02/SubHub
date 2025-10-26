import { View, Text, TouchableOpacity } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { NotificationHistory } from "../../services/notificationService";

// Styled Components
const CardContainer = styled(View)<{ isRead: boolean }>`
  background-color: ${(props) => (props.isRead ? "transparent" : "#f0f8ff")};
  padding: 16px;
  border-bottom-width: 1px;
  border-bottom-color: #e0e0e0;
  flex-direction: row;
  align-items: center;
`;

const IconContainer = styled(View)<{ isRead: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 20px;
  background-color: ${(props) => (props.isRead ? "#e0e0e0" : "#4a90e2")};
  justify-content: center;
  align-items: center;
  margin-right: 12px;
`;

const ContentContainer = styled(View)`
  flex: 1;
`;

const TitleText = styled(Text)<{ isRead: boolean }>`
  font-size: 16px;
  font-family: Paperlogy-SemiBold;
  color: ${(props) => (props.isRead ? "#888" : "#333")};
  margin-bottom: 4px;
`;

const BodyText = styled(Text)<{ isRead: boolean }>`
  font-size: 14px;
  font-family: Paperlogy-Regular;
  color: ${(props) => (props.isRead ? "#999" : "#666")};
  margin-bottom: 4px;
`;

const TimeText = styled(Text)`
  font-size: 12px;
  font-family: Paperlogy-Regular;
  color: #999;
`;

const UnreadBadge = styled(View)`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background-color: #ff6b6b;
  margin-left: 8px;
`;

const DeleteButton = styled(TouchableOpacity)`
  background-color: #ff6b6b;
  justify-content: center;
  align-items: center;
  width: 80px;
  height: 100%;
`;

const DeleteButtonText = styled(Text)`
  color: #fff;
  font-size: 14px;
  font-family: Paperlogy-SemiBold;
`;

// Props
interface NotificationCardProps {
  notification: NotificationHistory;
  onPress: () => void;
  onDelete?: () => void;
}

// Component
export default function NotificationCard({
  notification,
  onPress,
  onDelete,
}: NotificationCardProps) {
  const theme = useColors();

  // 시간 포맷팅
  const formatTime = (isoString: string): string => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return "방금 전";
    } else if (diffMins < 60) {
      return `${diffMins}분 전`;
    } else if (diffHours < 24) {
      return `${diffHours}시간 전`;
    } else if (diffDays < 7) {
      return `${diffDays}일 전`;
    } else {
      return `${date.getMonth() + 1}월 ${date.getDate()}일`;
    }
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <CardContainer isRead={notification.isRead}>
        <IconContainer isRead={notification.isRead}>
          <Ionicons
            name="notifications"
            size={20}
            color={notification.isRead ? "#999" : "#fff"}
          />
        </IconContainer>
        <ContentContainer>
          <TitleText isRead={notification.isRead}>
            {notification.title}
          </TitleText>
          <BodyText isRead={notification.isRead}>{notification.body}</BodyText>
          <TimeText>{formatTime(notification.sentAt)}</TimeText>
        </ContentContainer>
        {!notification.isRead && <UnreadBadge />}
      </CardContainer>
    </TouchableOpacity>
  );
}
