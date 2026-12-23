# 0001. 앱·서버·웹을 bun workspaces와 Turborepo로 한 저장소에 둔다

- 상태: 확정
- 날짜: 2026-11-23

## 배경

저장소 전체가 Expo 앱 하나였다. 여기에 사진 분석 서버와 웹을 더하려 했고, 앱과 서버가 API 응답 형식을 따로 적으면 한쪽만 바뀌어 어긋날 수 있었다.

## 결정

- `app/`, `server/`, `web/`, `packages/*`를 bun workspaces로 묶고, 타입 검사·빌드 같은 작업은 Turborepo로 돌린다.
- lock 파일은 루트의 `bun.lock` 하나만 둔다.
- bun의 linker는 `hoisted`로 둔다. 기본값인 isolated 설치에서는 Metro와 네이티브 autolinking이 패키지를 찾지 못할 위험이 크다고 봤다.

## 검토한 다른 방법

- bun workspaces만 쓰기: 도구는 줄지만 여러 패키지의 작업을 한 번에 돌리고 결과를 캐시할 수 없다.
- 폴더만 나누고 각자 설치하기: 배포 설정은 가장 단순하지만 코드를 공유할 수 없다.

## 결과

- 앱과 서버가 같은 API 타입을 쓴다([shared 0001](../shared/0001-share-typescript-source.md)).
- React가 여러 버전으로 설치되면 앱이 실행 중에 깨질 수 있어, 앱과 웹의 React 버전을 맞춰야 한다.
- 빌드 환경의 bun 버전이 다르면 `bun.lock`을 다르게 풀어 설치가 실패한다. 실제로 EAS에서 겪어 `eas.json`에 저장소와 같은 버전을 고정했다(`d426476`).
