# ADR · 서버

`server/`(Hono on Cloudflare Workers)에 대한 결정.

| 번호 | 결정 | 상태 | 날짜 |
|---|---|---|---|
| [0001](0001-preset-catalog-in-d1.md) | 인기 서비스 목록은 앱에 넣지 않고 D1에 둔다 | 확정 | 2026-12-05 |
| [0002](0002-workers-ai-ocr-with-fallback.md) | 사진 분석은 Workers AI로 하고, 실패하면 다른 모델로 한 번 더 한다 | 확정 | 2026-12-08 |
| [0003](0003-no-ocr-result-storage.md) | 사진과 분석 결과는 저장하거나 캐시하지 않는다 | 확정 | 2026-12-08 |
| [0004](0004-cap-ocr-cost-only.md) | 사진 분석 서버는 비용 상한만 지킨다 | 확정 | 2026-12-08 |

쓰는 법은 [ADR 안내](../README.md)를 본다.
