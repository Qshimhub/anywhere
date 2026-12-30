# 인수인계 노트
마지막 작성: 2026-12-30, Claude (Opus 5.6)

## 목표
- `SPEC.md` 기준 어디로든문을 유튜브 정책에 맞춰 공개 배포할 수 있는 상태로 만든다.

## 지금 상태
- `C01-A`(플레이어 정책 준수), `C02-A`(공식 YouTube Data API v3 전환) 구현·검증·로컬 커밋 완료(`811c039`). 푸시·배포는 하지 않았다.
- 실제 Google API 호출은 키가 없어 미검증이다. 모의 서버로만 확인했다.

## 한 것
- 플레이어 덮개·잘라내기·닫힌 상태 재생을 없앴고, 도시·나라 이름을 영상 아래로 옮겼다.
- 갱신 스크립트에서 웹페이지 수집을 없앴고, 캠 30개에 `channelId`를 넣었다.
- 자세한 결과와 시험 내역: `.ai/exchange/05-policy-fix-result.md`

## 다음 할 일
1. 사용자: 로컬(`python3 -m http.server 8787` → `http://localhost:8787`)에서 써 보고 불편한 점을 알려준다. iPhone·Android에서 소리도 확인한다.
2. 사용자: `YOUTUBE_API_KEY`를 발급받는다(방법은 키 없이 `node scripts/refresh-cams.mjs`를 실행하면 나온다). 그다음 `--dry-run`으로 실제 API를 확인한다.
3. 저장소 공개·푸시·배포는 사용자 승인 후 진행하고, GitHub 시크릿에 `YOUTUBE_API_KEY`를 등록한 뒤 워크플로를 수동으로 한 번 실행해 본다.

## 건드린 파일
- `index.html`, `styles.css`, `app.js`, `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`, `SPEC.md`, `AGENTS.md`, `.ai/`

## 결정한 것과 이유
- 확정 시안: 02번 에디토리얼 갤러리 + 02번 갤러리 잉크. `C01-A`, `C02-A`도 사용자가 확정했다.
- 플레이어 틀의 `min-height: 200px`: 유튜브 최소 크기 규칙이다. 지우면 폭 372px 미만 화면에서 위반한다.
- 여는 연출 300ms: 문이 플레이어를 덮는 순간을 없애면서 재생보다 늦지 않게 하려는 값이다.
- 재생 중 일시정지는 사용자가 누른 것으로 보고 그대로 둔다. 소리 차단은 `onAutoplayBlocked`로 구분한다.

## 막힌 것 / 물어볼 것
- 실제 API 검증은 사용자의 키 발급을 기다린다.
- 선택: `search.list`의 `maxResults`를 15에서 50으로 늘릴지(동시 방송이 많은 채널 대비).
