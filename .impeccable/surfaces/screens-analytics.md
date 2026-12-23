---
version: 2
slug: "screens-analytics"
primary_target: "screens/analytics"
related_targets: []
---

# Analytics (분석) — 비율 막대

Scope: the 분석 tab (screens/analytics). Mode: Operate. Platform: adaptive. Inherits DESIGN.md. Component rules: DESIGN.md "Analytics Shares".
Job: "where does my money go?"

## Direction contract
THESIS: The screen says its conclusion first ("상위 3개가 지출의 70%예요") and the bars under it prove it. Refuses the donut-plus-legend default.
STORY: Read the conclusion → see the mint bars it talks about against the grey rest → read the two group totals → scan the list for exact amounts → switch 구독별 ↔ 카테고리별.
FIRST VIEWPORT: "분석", the conclusion, the monthly and yearly line, the segmented control, the bars card, and the first rows of the list.
SIGNATURE: only the items named in the conclusion are mint, and one line under them carries their total.
MOTION: bars grow once when the tab is first seen, and move between heights when the view is switched.
