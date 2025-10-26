# Implementation Plan

- [x] 1. 알림 권한 및 기본 설정

  - expo-notifications 설정 및 권한 요청 구현
  - 알림 채널 생성 (Android)
  - 알림 카테고리 설정 (iOS)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 1.1 알림 권한 요청 함수 구현

  - `services/notificationService.ts` 파일 생성
  - `requestPermissions()` 메서드 구현
  - `checkPermissions()` 메서드 구현
  - 권한 상태를 AsyncStorage에 저장
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 1.2 플랫폼별 알림 설정

  - Android notification channel 생성
  - iOS notification category 설정
  - 알림 아이콘 및 사운드 설정
  - _Requirements: 1.1_

- [x] 2. 날짜 계산 유틸리티 구현

  - 결제일 기반 알림 날짜 계산 로직 구현
  - 월별 마지막 날 처리 (28, 29, 30, 31일)
  - 윤년 처리
  - _Requirements: 2.1, 2.6_

- [x] 2.1 날짜 계산 함수 작성

  - `utils/dateCalculator.ts` 파일 생성
  - `calculateNextNotificationDate()` 함수 구현
  - `getLastDayOfMonth()` 함수 구현
  - `isLeapYear()` 함수 구현
  - _Requirements: 2.1, 2.6_

- [ ]\* 2.2 날짜 계산 단위 테스트

  - 다양한 결제일에 대한 테스트 케이스 작성
  - 경계값 테스트 (1일, 31일)
  - 윤년 테스트
  - _Requirements: 2.1, 2.6_

- [x] 3. 알림 스케줄링 구현

  - 구독 추가 시 알림 예약
  - 구독 수정 시 알림 재예약
  - 구독 삭제 시 알림 취소
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3.1 알림 예약 메서드 구현

  - `schedulePaymentNotification()` 메서드 구현
  - expo-notifications의 `scheduleNotificationAsync()` 사용
  - 알림 ID를 AsyncStorage에 저장
  - _Requirements: 2.1, 2.5_

- [x] 3.2 알림 취소 메서드 구현

  - `cancelNotification()` 메서드 구현
  - `cancelAllNotifications()` 메서드 구현
  - AsyncStorage에서 알림 ID 삭제
  - _Requirements: 2.3_

- [x] 3.3 알림 재예약 로직 구현

  - `rescheduleAllNotifications()` 메서드 구현
  - 모든 구독에 대해 알림 취소 후 재예약
  - _Requirements: 2.2, 6.1, 6.2_

- [x] 4. 알림 내용 구성

  - 알림 제목 및 본문 생성
  - 알림 데이터 구조 정의
  - 알림 탭 시 앱 열기 처리
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 4.1 알림 콘텐츠 생성 함수 구현

  - `createNotificationContent()` 함수 구현
  - 서비스명, 금액, 결제일을 포함한 메시지 생성
  - 알림 데이터에 구독 정보 포함
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 4.2 알림 응답 핸들러 구현

  - `handleNotificationResponse()` 함수 구현
  - 알림 탭 시 Home 화면으로 네비게이션
  - 알림을 읽음으로 표시
  - _Requirements: 3.4_

- [x] 5. 알림 내역 저장 및 관리

  - 알림 발송 시 내역 저장
  - 알림 내역 조회
  - 읽음 상태 업데이트
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 5.1 알림 내역 저장 메서드 구현

  - `saveNotificationHistory()` 메서드 구현
  - AsyncStorage에 알림 정보 저장
  - 알림 ID, 구독 정보, 발송 시간, 읽음 상태 포함
  - _Requirements: 4.1, 4.2_

- [x] 5.2 알림 내역 조회 메서드 구현

  - `getNotificationHistory()` 메서드 구현
  - 최근 30일 이내의 알림만 반환
  - 날짜 기준 내림차순 정렬
  - _Requirements: 4.3_

- [x] 5.3 읽음 상태 업데이트 메서드 구현

  - `markAsRead()` 메서드 구현
  - `markAllAsRead()` 메서드 구현
  - AsyncStorage 업데이트
  - _Requirements: 4.5_

- [x] 5.4 오래된 알림 정리 메서드 구현

  - `cleanupOldNotifications()` 메서드 구현
  - 30일 이상 된 알림 자동 삭제
  - 앱 시작 시 자동 실행
  - _Requirements: 4.4_

- [ ] 6. 알림 내역 삭제 기능

  - 개별 알림 삭제
  - 모든 알림 삭제
  - 삭제 확인 다이얼로그
  - _Requirements: 5.2, 5.3, 5.4, 5.5_

- [ ] 6.1 알림 삭제 메서드 구현

  - `deleteNotification()` 메서드 구현
  - `deleteAllNotifications()` 메서드 구현
  - AsyncStorage에서 알림 제거
  - _Requirements: 5.3, 5.5_

- [ ] 7. NotificationContext 구현

  - 알림 상태 전역 관리
  - 알림 관련 메서드 제공
  - 설정 관리
  - _Requirements: 1.4, 5.1, 5.2, 5.3, 5.4, 5.5, 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 7.1 NotificationContext 및 Provider 생성

  - `context/NotificationProvider.tsx` 파일 생성
  - NotificationContextType 인터페이스 정의
  - 알림 상태 관리 (notifications, unreadCount, isEnabled 등)
  - _Requirements: 5.1_

- [ ] 7.2 알림 관리 메서드 통합

  - loadNotifications, markAsRead, deleteNotification 등 메서드 구현
  - NotificationService 메서드 호출
  - 상태 업데이트
  - _Requirements: 5.2, 5.3, 5.4, 5.5_

- [ ] 7.3 알림 설정 메서드 구현

  - `toggleNotifications()` 메서드 구현
  - `setNotificationTime()` 메서드 구현
  - `setDaysBeforePayment()` 메서드 구현
  - AsyncStorage에 설정 저장
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 7.4 App.tsx에 NotificationProvider 통합

  - NotificationProvider로 앱 래핑
  - AuthProvider 다음에 배치
  - _Requirements: 5.1_

- [ ] 8. NotificationListScreen 구현

  - 알림 목록 UI 구현
  - 읽지 않은 알림 표시
  - 스와이프 삭제 기능
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 8.1 NotificationListScreen 컴포넌트 생성

  - `screens/NotificationList.tsx` 파일 생성
  - FlatList로 알림 목록 렌더링
  - 읽지 않은 알림과 읽은 알림 구분 표시
  - _Requirements: 5.1_

- [ ] 8.2 알림 카드 컴포넌트 구현

  - `components/notification/NotificationCard.tsx` 파일 생성
  - 서비스명, 금액, 발송 시간 표시
  - 읽음/읽지 않음 상태 시각적 표시
  - _Requirements: 5.1_

- [ ] 8.3 스와이프 삭제 기능 구현

  - react-native-gesture-handler 또는 Swipeable 사용
  - 스와이프 시 삭제 버튼 표시
  - 삭제 확인 없이 즉시 삭제
  - _Requirements: 5.2, 5.3_

- [ ] 8.4 "모두 읽음" 및 "모두 삭제" 버튼 구현

  - 헤더에 액션 버튼 추가
  - "모두 읽음" 버튼 클릭 시 markAllAsRead 호출
  - "모두 삭제" 버튼 클릭 시 확인 다이얼로그 표시
  - _Requirements: 5.4, 5.5_

- [ ] 8.5 빈 상태 UI 구현

  - 알림이 없을 때 EmptyState 컴포넌트 표시
  - "아직 받은 알림이 없습니다" 메시지
  - _Requirements: 5.1_

- [ ] 9. 알림 설정 UI 구현

  - Settings 화면에 알림 설정 섹션 추가
  - 알림 활성화/비활성화 토글
  - 알림 시간 선택
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 9.1 알림 설정 섹션 컴포넌트 생성

  - `components/settings/NotificationSettings.tsx` 파일 생성
  - 알림 활성화 토글 스위치
  - 권한 상태 표시
  - _Requirements: 7.1, 1.4_

- [ ] 9.2 알림 시간 선택 UI 구현

  - 시간 선택 Picker 또는 모달
  - 0-23시 선택 가능
  - 선택한 시간 표시
  - _Requirements: 7.4_

- [ ] 9.3 알림 전송 시점 선택 UI 구현

  - 1-7일 전 선택 가능
  - 기본값: 1일 전
  - _Requirements: 7.5_

- [ ] 9.4 권한 설정 안내 UI 구현

  - 권한이 없을 때 안내 메시지 표시
  - "설정으로 이동" 버튼
  - Linking.openSettings() 사용
  - _Requirements: 1.2_

- [ ] 10. 알림 동기화 구현

  - 앱 시작 시 알림 스케줄 검증
  - 구독 변경 시 알림 동기화
  - 누락된 알림 재예약
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 10.1 알림 동기화 메서드 구현

  - `syncNotifications()` 메서드 구현
  - 모든 구독의 알림 스케줄 확인
  - 누락된 알림 재예약
  - _Requirements: 6.1, 6.2_

- [ ] 10.2 앱 시작 시 동기화 실행

  - App.tsx에서 useEffect로 동기화 실행
  - 권한 확인 후 동기화
  - _Requirements: 6.1_

- [ ] 10.3 구독 변경 시 동기화 트리거

  - useSubscriptions 훅에서 구독 변경 감지
  - 변경 시 syncNotifications 호출
  - _Requirements: 6.2_

- [ ] 11. 배지 관리 구현

  - 읽지 않은 알림 수 배지 표시
  - 알림 읽음 시 배지 감소
  - 모두 읽음 시 배지 제거
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 11.1 배지 카운트 업데이트 메서드 구현

  - `updateBadgeCount()` 메서드 구현
  - expo-notifications의 `setBadgeCountAsync()` 사용
  - 읽지 않은 알림 수 계산
  - _Requirements: 8.1, 8.4_

- [ ] 11.2 배지 제거 메서드 구현

  - `clearBadge()` 메서드 구현
  - 배지 카운트를 0으로 설정
  - _Requirements: 8.3, 8.5_

- [ ] 11.3 알림 상태 변경 시 배지 업데이트

  - markAsRead 호출 시 배지 감소
  - markAllAsRead 호출 시 배지 제거
  - 새 알림 수신 시 배지 증가
  - _Requirements: 8.2, 8.3_

- [ ] 12. 구독 서비스와 통합

  - 구독 추가 시 알림 예약
  - 구독 수정 시 알림 재예약
  - 구독 삭제 시 알림 취소
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 12.1 useSubscriptions 훅 수정

  - createSubscription 후 알림 예약
  - updateSubscription 후 알림 재예약
  - deleteSubscription 후 알림 취소
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 12.2 CameraCapture 화면 수정

  - 구독 추가 성공 시 알림 예약
  - 결제일이 있는 경우만 예약
  - _Requirements: 2.1, 2.4_

- [ ] 13. 네비게이션 통합

  - MainStack에 NotificationList 화면 추가
  - Header에 알림 아이콘 추가
  - 읽지 않은 알림 배지 표시
  - _Requirements: 3.4, 5.1_

- [ ] 13.1 MainStack에 NotificationList 추가

  - `navigations/MainStack.tsx` 수정
  - NotificationList 화면 라우트 추가
  - _Requirements: 5.1_

- [ ] 13.2 Header에 알림 아이콘 추가

  - `components/home/Header.tsx` 수정
  - 종 모양 아이콘 추가
  - 읽지 않은 알림 수 배지 표시
  - 아이콘 클릭 시 NotificationList로 이동
  - _Requirements: 5.1, 8.1_

- [ ] 14. 에러 핸들링 및 사용자 피드백

  - 알림 권한 거부 시 안내
  - 알림 예약 실패 시 재시도
  - 네트워크 오류 처리
  - _Requirements: 1.2, 2.1, 6.5_

- [ ] 14.1 에러 핸들러 구현

  - `utils/notificationErrorHandler.ts` 파일 생성
  - 알림 관련 에러 코드 매핑
  - 한국어 에러 메시지 반환
  - _Requirements: 1.2_

- [ ] 14.2 Toast 메시지 통합

  - 알림 예약 성공/실패 메시지
  - 알림 삭제 성공 메시지
  - 권한 관련 안내 메시지
  - _Requirements: 1.2, 2.1_

- [ ]\* 15. 테스트 작성

  - 날짜 계산 로직 테스트
  - 알림 스케줄링 테스트
  - 알림 내역 관리 테스트
  - _Requirements: 2.1, 2.6, 4.1, 4.2, 4.3_

- [ ]\* 15.1 날짜 계산 단위 테스트

  - calculateNextNotificationDate 함수 테스트
  - 다양한 결제일 시나리오 테스트
  - 경계값 테스트
  - _Requirements: 2.1, 2.6_

- [ ]\* 15.2 NotificationService 단위 테스트

  - schedulePaymentNotification 메서드 테스트
  - cancelNotification 메서드 테스트
  - saveNotificationHistory 메서드 테스트
  - _Requirements: 2.1, 4.1_

- [ ]\* 15.3 통합 테스트

  - 구독 추가 → 알림 예약 → 알림 발송 플로우 테스트
  - 알림 내역 저장 및 조회 테스트
  - _Requirements: 2.1, 4.1, 4.3_

- [ ] 16. 문서화 및 배포 준비

  - README 업데이트
  - 알림 기능 사용 가이드 작성
  - 권한 설정 안내 추가
  - _Requirements: 1.1, 1.2_

- [ ] 16.1 README 업데이트

  - 알림 기능 섹션 추가
  - 권한 설정 방법 문서화
  - 알림 시간 설정 방법 안내
  - _Requirements: 1.1, 1.2_

- [ ] 16.2 사용자 가이드 작성
  - 알림 설정 방법
  - 알림 내역 확인 방법
  - 문제 해결 가이드
  - _Requirements: 1.2, 7.1_
