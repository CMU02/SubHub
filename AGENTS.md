# SubHub 에이전트 지침

구독 관리 앱. bun workspaces + Turborepo 모노레포. 답변·커밋·UI 문구는 한국어.

## 구조

- `app/`: Expo SDK 58 · React Native 0.88 앱 (본체)
  - `domain/`: 화면과 무관한 순수 계산(결제일, 홈의 아이콘 판, 금액). 테스트는 `domain/__tests__/`
  - `screens/<화면>/`: `*.logic.tsx`(상태·핸들러) + `*.screen.tsx`(그리기) + `use*Data.ts`, 개발용 `devSample.ts`
  - `components/`: 공용 UI (Uniwind className + HeroUI Native)
  - `stores/`: zustand, `services/`: 광고·알림·OCR·환율·저장소
  - `locales/{ko,en,ja}.json`: 모든 문구. 새 키는 세 파일에 함께 추가
- `server/`: Hono on Cloudflare Workers (OCR API)
- `web/`: Next.js
- `packages/shared/`: 앱·서버 공유 타입, 앱·웹이 함께 쓰는 한 판 배치(`board.ts`)
- `docs/`
  - `adr/<스택>/`: 설계 결정 기록. 스택은 `common`, `app`, `server`, `web`, `shared`. 쓰는 법은 `docs/adr/README.md`
  - `superpowers/`: 작업용 설계(`specs/`)·계획(`plans/`). 각자 컴퓨터에만 두고 커밋하지 않는다

## 명령 (루트에서)

```bash
bun install
bun run typecheck      # 전체 tsc
bun run check          # Biome 린트+포맷 검사
bun run check:fix      # 자동 수정
cd app && bun test     # 도메인 테스트 (bun test)
cd server && bun test  # 서버 테스트
cd app && bun run start  # Metro (dev client)
```

- 작업을 마치기 전에 `typecheck`, `check`, `bun test`를 모두 통과시킨다. PR에서는 CI가 같은 검사를 다시 돌린다.
- `checks`가 통과하면 CI가 SonarQube Cloud 분석과 앱·서버 테스트 커버리지를 보낸다(`sonar-project.properties`). 필수 검사는 아니지만 새로 나온 지적은 합치기 전에 확인한다.
- E2E: `app/.maestro/*.yaml` (Maestro).

## 디자인

- 기준 문서: `DESIGN.md`(토큰·컴포넌트 규칙). 바꾸지 않기로 한 제품·브랜드 결정은 `docs/adr/app/`(0005 기기에만 저장, 0006 브랜드 유지).
- 색·둥글기·타입 토큰을 바꿀 때는 `DESIGN.md`와 `app/global.css`를 함께 고친다. 같은 색이 `global.css`의 라이트·다크 블록마다 HeroUI 변수(`--accent` 등)와 토큰(`--color-brand` 등)에 있으니 모두 바꾼다.
- 색은 토큰 className(`bg-surface`, `text-ink-2` 등)만 쓴다. hex를 코드에 박지 않는다.
- 민트(brand)는 주요 동작·선택에만. 구독 색은 식별 표시(아이콘 타일, 홈에서 펼친 카드, 상세 블록, 달력의 결제일, 색 견본)에만. 행·카드 옆에 세로 색 막대를 두지 않는다.
- 모션은 사용자가 일으킨 변화를 설명할 때만(카드 펼치기, 페이지 넘기기, 추가 메뉴). 값은 `app/constants/motion.ts`. Reanimated 사용, 동작 줄이기(`useReducedMotion`) 함께 처리.
- iOS는 HIG, Android는 Material 3 구조. 문구는 해요체.

## 코드 규칙

- 계산 로직은 `domain/`에 순수 함수로 두고 테스트를 먼저 쓴다.
- 금액은 표 숫자(tabular)·오른쪽 정렬. 통화 변환은 `domain/money.ts`.
- `any` 대신 `unknown` + 좁히기. 린트 예외는 `biome-ignore <rule>: <이유>`로 이유를 적는다.
- 개발 전용 코드는 `__DEV__`로 감싸 릴리스 번들에서 빠지게 한다.

## 커밋·브랜치

- 메시지: `type: 한국어 설명` (feat, fix, refactor, style, build, chore, docs, test).
- 논리 단위로 나눠 커밋. 포맷 변경과 동작 변경을 섞지 않는다.
- AI 서명·`Co-Authored-By`·세션 트레일러를 넣지 않는다.
- 푸시는 요청받았을 때만.
- `main`에는 직접 푸시하지 않는다. 브랜치에서 PR을 만들고 CI(`.github/workflows/ci.yml`의 `checks`)가 통과한 뒤 합친다.

## 빌드·출시

- EAS 프로젝트 `@hyeonjun1968/SubHub`. 버전 번호는 EAS 원격 관리(`appVersionSource: remote`, production `autoIncrement`).
- `eas build -p ios|android --profile production`, iOS 제출은 `eas submit -p ios --latest`.
- Android 업로드 키(`cmu02`)는 EAS에 등록되어 있다. 새 키스토어를 생성하지 않는다.
- 비밀값(키 비밀번호, Sentry 토큰 등)은 채팅·코드에 두지 않는다. EAS 환경 변수나 키체인을 쓴다.
