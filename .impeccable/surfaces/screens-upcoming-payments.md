---
version: 1
slug: "screens-upcoming-payments"
primary_target: "screens/upcoming-payments"
related_targets: []
---

# Upcoming payments (결제 예정) — v2

Scope: the 결제 예정 tab (screens/upcoming-payments). Mode: Operate. Platform: adaptive. Inherits the v2 world in DESIGN.md (route-line signature; the navy arrival board is retired app-wide); composition chosen on the decision page.
Job: see when each payment lands this month and next, pick a day to see what arrives, control payment reminders. Real behavior: reminders fire 1 day before at 09:00 (services/notificationService.ts defaults); strings in locales/ko.json `upcomingPayments.*`.

## Direction contract
THESIS: The month as a stop timetable — a calendar whose paydays carry route-color dots, and the selected-day stop card answering "what arrives on this day". Refuses a plain chronological list.
OWN-WORLD: inherited v2 world (DESIGN.md): neutral ground, white calendar panel, white stop card for the selected day with countdown-ink D-n (navy board retired app-wide), mint only for actions/selected tab, route-color dots only on paydays, Paperlogy, tabular figures.
STORY: Open tab → read "이번 달 남은 결제 ₩12,290 · 2건" → scan the month for dots → tap a day → stop card shows that day's payments with a large D-n (closeness is carried by D-n and the route; the closeness bar retired with the navy board) → toggle reminders.
FIRST VIEWPORT: Large title "결제 예정"; summary line; month calendar card (2026년 11월, ‹ › month nav, weekday row, today 23 ringed in brand-ink, selected 25 filled navy with white numeral, paydays with route-color dots, next-month days dimmed); below it the selected-day stop card (white surface: header "11월 25일 (수)" followed by a large D-2 (Countdown 22 Bold, countdown-ink), one row per payment with a route-color stop ring, name, "매월 25일 · 곧 결제", amount right-aligned; D-n in countdown ink); reminder row "결제 알림 받기 / 결제일 하루 전 오전 9시" with native switch; tab bar with 결제 예정 selected.
SIGNATURE: selecting a day re-points the stop card to that date (card header becomes the date), and a 4pt mint route segment links the paydays of the selected week, starting at the today ring when today is in that week, with small stop rings at the paydays; days before today and past paydays are dimmed (hollow ink-3 rings); the summary line follows the displayed month ("이번 달 남은 결제 …" for the current month, "12월 결제 예정 ₩81,680 · 6건" for a future month); days with several payments show stacked dots (max 3, then "+n"); a day with nothing shows the stop card empty line "이 날은 결제가 없어요"-style copy from ko.json if it exists, else flagged new copy.
FORM: month calendar + selected-day board, structure 3 of 7 on the ordered list; seed:36ddffa94b5839d0.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
