# ADR (설계 결정 기록)

나중에 "왜 이렇게 했지?"가 궁금해질 결정을 스택별로 남긴다. 되돌리기 어렵거나, 다른 선택지를 두고 고민했거나, 코드만 봐서는 이유를 알 수 없는 결정이 대상이다.

## 스택별 폴더

| 폴더 | 범위 |
|---|---|
| [`common/`](common/README.md) | 저장소 전체, 또는 두 스택 이상에 걸친 결정 (모노레포, CI, 배포 방식) |
| [`app/`](app/README.md) | `app/`: Expo · React Native 앱 |
| [`server/`](server/README.md) | `server/`: Hono on Cloudflare Workers |
| [`web/`](web/README.md) | `web/`: Next.js |
| [`shared/`](shared/README.md) | `packages/shared/`: 앱·서버 공유 타입 |

## 쓰는 법

1. [`template.md`](template.md)를 해당 스택 폴더에 `0001-짧은-영어-제목.md`로 복사한다. 번호는 스택마다 0001부터 따로 매긴다.
2. 내용을 채우고, 그 폴더의 `README.md` 목록에 한 줄 추가한다.
3. 결정이 바뀌면 예전 문서를 고쳐 쓰지 않는다. 새 ADR을 쓰고, 예전 문서의 상태를 `대체됨`으로 바꿔 새 문서를 링크한다.

저장소가 공개되어 있으므로 비밀값, 계정 정보, 비공개 링크는 적지 않는다.
