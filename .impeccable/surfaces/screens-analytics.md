---
version: 1
slug: "screens-analytics"
primary_target: "screens/analytics"
related_targets: []
---

# Analytics (분석) — v2

Scope: the 분석 tab (screens/analytics). Mode: Operate. Platform: adaptive. Inherits the v2 world (DESIGN.md + Home contract: route-line signature, neutral ground, mint = route + only action color, route colors quarantined to identity marks (stop rings, payday dots, tiles, swatches, share bars), countdown ink for D-n, flat, Paperlogy, tabular figures). Composition chosen on the decision page.
Job: "where does my money go?" — rank subscriptions (or categories) by monthly KRW-equivalent cost, see each one's share and the cumulative share. Real strings: locales/ko.json `analytics.*`.

## Direction contract
THESIS: A cost ranking, not a chart gallery: every subscription in a line ordered by what it costs, each with its share and the running total share, so the top few that matter are obvious. Refuses the donut-plus-legend default.
OWN-WORLD: inherited v2. Rows use the route-stop ring (white disc, 4pt route-color ring) as the identity mark; share bars in the subscription's route color on a neutral track; the one-line insight sits on insight-container with on-insight-container text (information, not a state, so not brand-container).
STORY: Open tab → read "이번 달 ₩81,680 · 연간 ₩980,160" → read the insight ("상위 3개가 지출의 70%예요", new copy, computed) → scan the ranked rows → switch 구독별 ↔ 카테고리별.
FIRST VIEWPORT: Large title "분석" (iOS) / top app bar (Android); summary line; segmented control 구독별 | 카테고리별 (native); insight container; card "비싼 순 · 6개" with rows: ring + name, right-aligned amount (USD rows show "$20.00" + "≈ ₩29,000"), share bar, caption "35% · 누적 35%"; tab bar Selected=분석.
SIGNATURE: the cumulative share — each row's caption carries "누적 n%", and the row where the cumulative share first passes 70% gets a hairline divider labeled "여기까지 70%" (new copy) so the heavy hitters are fenced off. 카테고리별 view uses the same anatomy per category (생산성 ₩29,000 35%, 스트리밍 ₩28,400 35%, 음악 ₩11,990 15%, 쇼핑 ₩7,890 10%, 클라우드 ₩4,400 5%; shares use largest-remainder rounding so they sum to 100%, and 누적 is the running sum of displayed shares).
FORM: cost ranking with cumulative share, structure 4 of 7 on the ordered list; seed:62165a3d74ae600b.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
