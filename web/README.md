# SubHub 웹

SubHub 앱의 소개 페이지와 개인정보처리방침. Next.js로 만든 정적 사이트이고, Cloudflare Workers의 정적 자산으로 올린다. 대표 주소는 https://subhub.cmu02-studio.com 이다.

| 주소 | 내용 |
|---|---|
| `/`, `/en`, `/ja` | 소개 페이지 (한국어, 영어, 일본어) |
| `/privacy`, `/privacy/en`, `/privacy/ja` | 개인정보처리방침. 스토어에 등록하는 주소라 바꾸지 않는다 |

결정한 이유는 [`docs/adr/web/`](../docs/adr/web/README.md)에 있다.

## 명령 (`web/`에서)

```bash
bun run dev        # 개발 서버
bun run build      # out/에 정적 파일 만들기
bunx wrangler dev  # out/을 배포할 때와 같은 주소 규칙으로 띄우기
bun run typecheck
bun run fonts      # 글꼴 다시 나누기 (uv 필요)
bun run deploy     # 빌드하고 배포
```

## 고칠 곳

- **가격, 날짜, 서비스**: `src/content/services.ts`. 합계와 비율, D-n, 막대, 영수증, 공유 이미지는 여기 값으로 계산한다.
- **문구**: `src/content/landing.ts`. 개인정보처리방침 문구는 앱과 같은 `app/locales/*.json`에서 고친다.
- **검색 노출**: 사이트맵은 `src/app/sitemap.ts`가 `src/content/locales.ts`의 `PATHS`로 만들고, 앱 정보(schema.org)는 `src/components/landing/StructuredData.tsx`에 있다. `public/robots.txt`에는 사이트맵 주소만 적는다. 크롤러 규칙은 Cloudflare 대시보드에서 관리한다.
- **응답 헤더**: `public/_headers`. 이름에 해시가 없는 파일에는 `immutable`을 붙이지 않는다.
- **App Store 주소**: 공개되면 `src/content/landing.ts`의 `APP_STORE_URL`에 넣는다. 넣기 전에는 "출시 예정"으로 보이고 눌리지 않는다.
- **색**: `src/app/globals.css`. 앱 토큰(`DESIGN.md`)과 같은 값을 쓴다.
- **아이콘 판**: 앱 홈과 같은 모양을 `src/components/landing/IconGrid.tsx`와 CSS로 그린다. 치수는 첫 화면이 `Hero.module.css`, 휴대폰 그림이 `Phone.module.css`에 있다. 앱 홈(`app/domain/homeGrid.ts`의 `GRID`)의 치수를 바꾸면 휴대폰 그림도 함께 고친다. 타일 색은 앱과 같은 `@subhub/shared`의 `boardColor`로 계산한다.
- **공유 이미지**: `src/app/og/[file]/route.tsx`. 이미지 렌더러가 `lucide-react` 컴포넌트를 그리지 못해 `src/lib/glyphNodes.ts`에서 선 정보만 꺼내 쓴다. 아이콘을 추가하면 `src/lib/icons.tsx`와 함께 고친다.

## 글꼴

세 언어 모두 Paperlogy를 쓴다. `scripts/build-fonts.py`가 `app/assets/fonts`의 원본을 woff2 조각으로 나눠 `public/fonts/paperlogy/`에 두고, `src/app/fonts.css`와 `src/lib/fontFiles.ts`를 만든다. 만든 파일은 직접 고치지 않는다.

- 문구를 고친 뒤 `bun run fonts`를 돌리면 새 글자가 언어별 조각에 들어간다. 돌리지 않아도 글자는 나머지 조각에서 받아 나오고, 받는 파일만 늘어난다.
- 화면에 쓰는 굵기는 400, 600, 700이다. 늘리려면 스크립트의 `WEIGHTS`를 함께 고친다.
- Paperlogy에는 `、` `。` `（` `）` 같은 전각 기호가 없다. 일본어 페이지에서 이 글자만 기기의 일본어 글꼴로 나온다.
- 라이선스는 SIL OFL 1.1이고 `public/fonts/paperlogy/OFL.txt`에 있다. 원본에 예약 글꼴 이름(Reserved Font Name)이 없어 나눈 파일도 같은 이름을 쓴다.
