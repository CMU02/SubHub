// 랜딩 문구. 줄바꿈(\n)은 넓은 화면의 줄 나눔이고, 본문은 좁은 화면에서 이어 붙음.
// 문구를 고친 뒤 `bun run fonts`를 다시 돌리면 새 글자가 언어별 글꼴 묶음에 들어감 (돌리지 않아도 글자는 나옴)
import type { Locale } from "./locales";

/** 공개되면 주소를 넣음. null이면 "출시 예정"으로 보이고 눌리지 않음 */
export const APP_STORE_URL: string | null = null;
export const GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.hyeonjun1968.SubHub";

export interface LandingCopy {
  meta: { title: string; description: string };
  /** 공유 이미지에 넣는 문구. Paperlogy에 없는 글자(、。！？ 등)를 쓰지 않음 */
  shareTitle: string;
  skip: string;
  nav: {
    label: string;
    language: string;
    overview: string;
    reminders: string;
    capture: string;
    privacy: string;
    download: string;
  };
  stores: {
    appStore: string;
    appStoreSoon: string;
    googlePlay: string;
  };
  hero: { title: string; lead: string; grid: string };
  overview: {
    title: string;
    body: string;
    rows: { term: string; detail: string }[];
    phone: {
      label: string;
      heading: string;
      summary: string;
      /** summary의 {days} */
      days: string;
      /** 앱 하단 탭 네 개 (app/locales의 tabs) */
      tabs: readonly string[];
    };
  };
  reminders: {
    title: string;
    body: string;
    month: string;
    weekdays: string[];
    today: string;
    switchTitle: string;
    switchDetail: string;
  };
  capture: {
    title: string;
    body: string;
    receipt: string;
    paidOn: string;
    plan: string;
    paidWith: string;
    card: string;
    total: string;
    readFromPhoto: string;
    price: string;
    paymentDay: string;
    paymentDayValue: string;
    currency: string;
    currencyValue: string;
    save: string;
    note: string;
  };
  analytics: { title: string; summary: string; totals: string };
  privacy: {
    title: string;
    points: { title: string; body: string }[];
    /** {policy} 자리에 개인정보처리방침 링크가 들어감 */
    note: string;
    policy: string;
  };
  download: { title: string };
  footer: { label: string };
}

export const LANDING: Record<Locale, LandingCopy> = {
  ko: {
    meta: {
      title: "SubHub | 구독료와 결제일을 한눈에 보는 구독 관리 앱",
      description:
        "구독마다 다른 결제일과 금액을 한 화면에 모아 보는 구독 관리 앱이에요. 결제일 전날 알려드리고, 가입 없이 쓸 수 있어요.",
    },
    shareTitle: "이번 달 구독료,\n언제 얼마나\n나가는지 한눈에",
    skip: "본문으로 건너뛰기",
    nav: {
      label: "주요 메뉴",
      language: "언어",
      overview: "한눈에 보기",
      reminders: "알림",
      capture: "AI 촬영",
      privacy: "개인정보",
      download: "앱 받기",
    },
    stores: {
      appStore: "App Store에서 받기",
      appStoreSoon: "App Store 출시 예정",
      googlePlay: "Google Play에서 받기",
    },
    hero: {
      title: "이번 달 구독료,\n언제 얼마나\n나가는지 한눈에",
      lead: "구독마다 다른 결제일과 금액을\n한 화면에 모아 보는 구독 관리 앱이에요.",
      grid: "한 달 구독료 예시",
    },
    overview: {
      title: "모든 구독이\n같은 크기로 보여요",
      body: "구독마다 아이콘 하나씩, 이름과 금액을 함께 보여드려요.\n누르면 결제일과 주기가 바로 아래에 펼쳐져요.",
      rows: [
        { term: "순서", detail: "가까운 결제부터, 7일 안이면 D-day 표시" },
        { term: "꾹 누르기", detail: "바로 수정하거나 삭제할 수 있어요" },
        { term: "다른 통화", detail: "원, 달러, 엔 중 하나로 합쳐요" },
      ],
      phone: {
        label: "SubHub 앱 홈 화면 예시",
        heading: "11월 구독료 · {count}개",
        summary: "연간 {amount} · 다음 결제까지 {days}",
        days: "{days}일",
        tabs: ["홈", "결제 예정", "분석", "설정"],
      },
    },
    reminders: {
      title: "결제일 전날\n오전 9시에 알려드려요",
      body: "결제 알림을 켜 두면 해지할지 말지 하루 먼저 정할 수 있어요.\n달력에는 이번 달에 남은 결제와 합계가 보여요.",
      month: "2026년 11월",
      weekdays: ["일", "월", "화", "수", "목", "금", "토"],
      today: "오늘",
      switchTitle: "결제 알림",
      switchDetail: "결제일 하루 전 오전 9시",
    },
    capture: {
      title: "영수증을 찍으면\n구독 정보를 채워 드려요",
      body: "AI가 사진에서 서비스 이름과 금액을 읽어요.\n저장하기 전에 직접 확인하고 고칠 수 있어요.",
      receipt: "결제 영수증",
      paidOn: "결제일",
      plan: "스탠다드 멤버십",
      paidWith: "결제 수단",
      card: "신용카드",
      total: "합계",
      readFromPhoto: "사진에서 읽은 내용이에요",
      price: "요금",
      paymentDay: "결제일",
      paymentDayValue: "매월 5일",
      currency: "통화",
      currencyValue: "원 (₩)",
      save: "저장",
      note: "사진이 없다면 인기 서비스에서 고르거나 직접 입력해도 돼요.",
    },
    analytics: {
      title: "어디에 가장 많이 쓰는지\n비싼 순서로 보여요",
      summary: "상위 3개가\n지출의 {percent}%예요",
      totals: "한 달 {month}, 1년이면 {year}",
    },
    privacy: {
      title: "가입 없이 써요.\n구독 정보는 내 휴대폰에만 있어요.",
      points: [
        {
          title: "계정이 없어요",
          body: "회원 가입도 로그인도 없어요.\n설치하면 바로 쓸 수 있어요.",
        },
        {
          title: "구독 정보를 보내지 않아요",
          body: "서비스 이름, 금액, 결제일은\n기기 안에만 저장해요.",
        },
        {
          title: "사진을 남기지 않아요",
          body: "AI 촬영 사진은 분석할 때만 보내고,\n끝나면 저장하지 않아요.",
        },
      ],
      note: "무료로 쓰는 대신 광고가 있어요. 광고와 오류 분석에 쓰는 기기 정보는 {policy}에 적어 두었어요.",
      policy: "개인정보처리방침",
    },
    download: { title: "다음 결제일이 언제인지\n지금 확인해 보세요" },
    footer: { label: "개인정보처리방침" },
  },
  en: {
    meta: {
      title: "SubHub | Subscription tracker with payment reminders",
      description:
        "A subscription tracker that shows every payment date and amount on one screen. Get a reminder the day before you pay, with no account needed.",
    },
    shareTitle: "Every subscription,\nwhen it bills\nand how much",
    skip: "Skip to content",
    nav: {
      label: "Main",
      language: "Language",
      overview: "Overview",
      reminders: "Reminders",
      capture: "AI capture",
      privacy: "Privacy",
      download: "Get the app",
    },
    stores: {
      appStore: "Download on the App Store",
      appStoreSoon: "App Store coming soon",
      googlePlay: "Get it on Google Play",
    },
    hero: {
      title: "Every subscription,\nwhen it bills\nand how much",
      lead: "A subscription tracker that shows every\npayment date and amount on one screen.",
      grid: "Example of a month of subscriptions",
    },
    overview: {
      title: "Every subscription,\nthe same size",
      body: "Each one gets an icon with its name and price.\nTap it and the payment date opens right below.",
      rows: [
        { term: "Order", detail: "Soonest first, with a 7-day countdown" },
        { term: "Long press", detail: "Edit or delete right there" },
        { term: "Currencies", detail: "Totaled in won, dollars or yen" },
      ],
      phone: {
        label: "Example of the SubHub home screen",
        heading: "November · {count} subscriptions",
        summary: "{amount} a year · next payment in {days}",
        days: "{days}d",
        tabs: ["Home", "Upcoming", "Analytics", "Settings"],
      },
    },
    reminders: {
      title: "A reminder at 9 AM\nthe day before you pay",
      body: "Turn on payment reminders to decide a day early whether to cancel.\nThe calendar shows what’s left to pay this month.",
      month: "November 2026",
      weekdays: ["S", "M", "T", "W", "T", "F", "S"],
      today: "Today",
      switchTitle: "Payment reminders",
      switchDetail: "9 AM, the day before",
    },
    capture: {
      title: "Snap a receipt,\nand AI fills in the rest",
      body: "AI reads the service name and price from your photo.\nYou can check and edit it before saving.",
      receipt: "Payment receipt",
      paidOn: "Payment date",
      plan: "Standard plan",
      paidWith: "Paid with",
      card: "Credit card",
      total: "Total",
      readFromPhoto: "Read from your photo",
      price: "Price",
      paymentDay: "Payment day",
      paymentDayValue: "Monthly on the 5th",
      currency: "Currency",
      currencyValue: "Dollar ($)",
      save: "Save",
      note: "No photo? Pick from popular services or type it in.",
    },
    analytics: {
      title: "See where most of it goes,\npriciest first",
      summary: "Your top 3 make up\n{percent}% of spending",
      totals: "{month} a month, {year} a year",
    },
    privacy: {
      title: "No sign-up.\nYour subscriptions stay on your phone.",
      points: [
        {
          title: "No account",
          body: "Nothing to sign up for or log in to.\nInstall it and start.",
        },
        {
          title: "Your list stays with you",
          body: "Service names, prices and dates\nare saved only on your device.",
        },
        {
          title: "Photos aren’t kept",
          body: "AI capture photos are sent only to be read,\nand aren’t stored afterward.",
        },
      ],
      note: "SubHub is free and shows ads. The {policy} explains the device information used for ads and error reports.",
      policy: "Privacy Policy",
    },
    download: { title: "Find out when\nyour next payment is" },
    footer: { label: "Privacy policy" },
  },
  ja: {
    meta: {
      title: "SubHub | 料金と支払日がひと目でわかるサブスク管理アプリ",
      description:
        "支払日も金額もばらばらな契約を、ひとつの画面にまとめるサブスク管理アプリです。支払日の前日にお知らせ。登録なしで使えます。",
    },
    shareTitle: "今月のサブスク料が\nひと目でわかる",
    skip: "本文へ移動",
    nav: {
      label: "メインメニュー",
      language: "言語",
      overview: "ひと目で",
      reminders: "通知",
      capture: "AI撮影",
      privacy: "プライバシー",
      download: "アプリを入手",
    },
    stores: {
      appStore: "App Storeからダウンロード",
      appStoreSoon: "App Storeで近日公開",
      googlePlay: "Google Playで手に入れよう",
    },
    hero: {
      title: "今月のサブスク料、\nいつ、いくらかが\nひと目でわかる",
      lead: "支払日も金額もばらばらな契約を、\nひとつの画面にまとめるサブスク管理アプリです。",
      grid: "1か月のサブスク料の例",
    },
    overview: {
      title: "どのサブスクも\n同じ大きさで並びます",
      body: "サブスクごとにアイコンをひとつ、名前と金額を添えて表示します。\nタップすると、すぐ下に支払日と周期が開きます。",
      rows: [
        { term: "順番", detail: "支払いが近い順。7日以内はD-dayを表示" },
        { term: "長押し", detail: "その場で編集や削除ができます" },
        { term: "別の通貨", detail: "ウォン、ドル、円のどれかで合計" },
      ],
      phone: {
        label: "SubHubアプリのホーム画面の例",
        heading: "11月のサブスク料 · {count}件",
        summary: "年間 {amount} · 次の支払いまで {days}",
        days: "{days}日",
        tabs: ["ホーム", "支払い予定", "分析", "設定"],
      },
    },
    reminders: {
      title: "支払日の前日、\n午前9時にお知らせ",
      body: "支払い通知をオンにすると、解約するかどうかを前日に決められます。\nカレンダーには今月の残りの支払いと合計が表示されます。",
      month: "2026年11月",
      weekdays: ["日", "月", "火", "水", "木", "金", "土"],
      today: "今日",
      switchTitle: "支払い通知",
      switchDetail: "支払日の前日 午前9時",
    },
    capture: {
      title: "レシートを撮れば、\nAIがサブスク情報を入力",
      body: "AIが写真からサービス名と金額を読み取ります。\n保存する前に確認して直せます。",
      receipt: "領収書",
      paidOn: "支払日",
      plan: "スタンダードプラン",
      paidWith: "支払い方法",
      card: "クレジットカード",
      total: "合計",
      readFromPhoto: "写真から読み取った内容です",
      price: "料金",
      paymentDay: "支払日",
      paymentDayValue: "毎月5日",
      currency: "通貨",
      currencyValue: "円 (¥)",
      save: "保存",
      note: "写真がないときは、人気サービスから選ぶか手動で入力できます。",
    },
    analytics: {
      title: "どこに一番使っているか、\n高い順にわかります",
      summary: "上位3件で\n支出の{percent}%です",
      totals: "月 {month}、年間 {year}",
    },
    privacy: {
      title: "登録なしで使えます。\nサブスク情報はスマホの中だけ。",
      points: [
        {
          title: "アカウント不要",
          body: "会員登録もログインもありません。\nインストールしたらすぐ使えます。",
        },
        {
          title: "サブスク情報は送りません",
          body: "サービス名、金額、支払日は\n端末の中だけに保存します。",
        },
        {
          title: "写真は残しません",
          body: "AI撮影の写真は分析のときだけ送信し、\n終わったあとは残しません。",
        },
      ],
      note: "無料で使える代わりに広告が表示されます。広告とエラー分析に使う端末情報は、{policy}に記載しています。",
      policy: "プライバシーポリシー",
    },
    download: { title: "次の支払日がいつか、\n確認してみましょう" },
    footer: { label: "プライバシーポリシー" },
  },
};
