---
version: 3
slug: "screens-upcoming-payments"
primary_target: "screens/upcoming-payments"
related_targets: []
---

# Upcoming payments (결제 예정) — 결제 달력

Scope: the 결제 예정 tab (screens/upcoming-payments). Mode: Operate. Platform: adaptive. Inherits DESIGN.md. Component rules: DESIGN.md "Payment Calendar".
Job: see when money leaves this month and next, check one day, and control reminders. Reminders fire one day before at 09:00 (services/notificationService.ts).

## Direction contract
THESIS: The month is the shelf of blocks laid out as a calendar: each payday is a square in its subscription's tint. Refuses dots under numerals and a chronological list alone.
STORY: Read "이번 달 남은 결제 ₩12,290 · 2건" → see which days are colored → read what is still to come → touch a day to see only that day → touch it again to go back → toggle reminders.
FIRST VIEWPORT: "결제 예정", the summary line, the month card with today in mint, "남은 결제", the reminder row.
SIGNATURE: same-day payments split the square into color layers, the way a Home block stacks them.
MOTION: the selection ring slides from day to day and the list fades in with it. Nothing moves on load.
