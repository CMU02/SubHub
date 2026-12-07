# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users
- **Primary:** individuals managing their own subscriptions (OTT, music, cloud, AI tools, shopping memberships). They open the app when a payment notification or card statement makes them ask "am I still using this?", and to check what is due soon.
- **Also primary:** office workers and freelancers whose personal subscriptions are mixed with work tools (SaaS, cloud, AI), often billed in different currencies.

## Product Purpose
SubHub gathers scattered subscriptions in one place ("흩어진 구독 서비스, 하나로 모아보세요") so the user always knows what they pay, how much in total (monthly/yearly), and what is due next. Success: no forgotten renewals and a clear, trusted total.

## Positioning
All four, confirmed by the user, together form the position:
- **Capture instead of typing:** photograph a receipt or payment screen; server OCR (OpenAI Vision via Cloudflare Workers) fills the subscription form.
- **No account, on-device data:** no sign-in; subscription data stays on the device (AsyncStorage). Only the captured image is sent for OCR.
- **Reminders before payment:** local notifications and a "due within 7 days" view.
- **Multi-currency totals:** subscriptions in KRW, USD, EUR, JPY converted into one total.

## Operating Context
- Short, task-driven sessions on a phone: check the total, see what is due, add a subscription after a new sign-up or receipt, delete one after cancelling.
- Add paths: AI photo capture (limited count, refilled weekly, extra refills by watching a rewarded ad), picking from the popular-services list (preset service and plan, then a short confirm sheet), or manual entry.
- Light, dark, and system theme; Korean, English, Japanese UI.

## Capabilities and Constraints
- Stack: React Native 0.81 + Expo 54, TypeScript, Uniwind (Tailwind CSS v4) + HeroUI Native, React Navigation (native bottom tabs with a native stack per tab), Reanimated, expo-notifications, Google Mobile Ads. Runs on iOS and Android; iOS `supportsTablet: true`.
- Subscription fields: service name, category (streaming, music, cloud, productivity, shopping, other), price, currency (KRW/USD/EUR/JPY), billing cycle (monthly/yearly), payment day, payment method, point color, icon.
- Ads are required: a rewarded ad for AI-capture refills, and an AdMob banner. The banner may move to a better position but must stay.
- Data never leaves the device except the OCR image; never imply cloud sync, accounts, or backup.
- The popular-services list is fetched from our server with a single GET that carries no parameters, body, or identifying headers (no search term, no chosen service, no device info). It sends no user data; the list is cached on the device.
- Undecided: tablet-specific layouts; whether notifications get their own surface beyond the upcoming-payments view.

## Brand Commitments
Binding (user-confirmed), even in a full redesign:
- Name **SubHub**.
- **Paperlogy** typeface (bundled in `assets/fonts`: Regular, Medium, SemiBold, Bold) for **all** UI text, including body and controls, on both iOS and Android (user chose this over the platform-font recommendation).
- Must never feel like a game: no badges-as-rewards, confetti, or showy animation.
- Mint brand color **#1FD1A7**.
- Current logo (`components/SubHubLogo.tsx`) and app icon (`assets/images/app_icon.png`, `logo_name*.png`).

## Evidence on Hand
- Real product copy in `locales/ko.json`, `en.json`, `ja.json`; README feature descriptions.
- No user testimonials, usage statistics, ratings, or press exist. Do not fabricate them.

## Product Principles
1. The total and the next payment are the answer users come for; every screen should get them there faster.
2. Adding a subscription should take seconds; capture or pick from the popular-services list first, typing as fallback.
3. Privacy by absence: no account, no server copy. Say it plainly and never contradict it.
4. Each OS should feel native to it (iOS conventions on iOS, Material conventions on Android) while staying recognizably SubHub.
5. Ads pay for the product but never interrupt the core check-total / add / delete tasks.
