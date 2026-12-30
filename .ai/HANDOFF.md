# 인수인계 노트
마지막 작성: 2026-12-30, Claude (Opus 5.6)

## 목표
- `SPEC.md` 기준 어디로든문을 유튜브 정책에 맞춰 공개 배포 가능한 상태로 완성하고 GitHub에 푸시한다.

## 지금 상태
- `C01-A`(플레이어 정책 준수), `C02-A`(공식 YouTube Data API v3 전환), 분홍 어디로든문 디자인, `.gitignore`, 재검수 지적(`I01`~`I04`, `S03`~`S05`), Gemini Neon 최종 검수(`09-final-audit-2.md`) 모두 완료.
- 캠 목록을 30개에서 146개(54개 국가·지역)로 늘렸다. 전부 재생·임베드·채널·제목을 확인했다. 상세는 `.ai/exchange/10-expand-cams-result.md`.
- 146개 캠 검수 지적(`I01`, `I02`, `S01`)을 수정하고 모의 API로 확인했다. 상세는 `.ai/exchange/12-cams-fix-result.md`.
- 캠 확장(`c1d8ae1`)부터는 로컬 커밋만 했다. 저장소 `https://github.com/Qshimhub/anywhere.git` (`main`)에 푸시하지 않았다.

## 한 것
- 화면(`index.html`, `styles.css`, `app.js`): 100% 16:9 노출, 덮개 0개, 하단 `.sill` 명조 도시명·`'문 닫기'`, 최초 닫힌 화면 유튜브 요청 0건, 고정 분홍 문틀 + 2단 입체 패널 + 둥근 금색 손잡이 + 파비콘.
- 갱신(`scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`, `data/cams.json`): 공식 YouTube Data API v3, `maxResults=50`, 146개 캠의 `channelId`, 더블린 `Dublin, Ireland`, 30% 이상 실패 경고, 원자적 저장, 중단 조건(검색 50회, 할당량 초과, 12분, 네트워크 오류 연속 5회).
- 검수·수정: Claude Opus 5.6 High ↔ GPT 6.3 Astra Medium 2회전 → Gemini Neon High 최종 검수 통과.
- `.gitignore`: `.env`, `.env.*`, `.DS_Store`, `*.tmp`.

## 다음 할 일
0. 사용자에게 확인받고 밀린 로컬 커밋을 푸시한다.
1. GitHub 저장소 `Actions` 탭에서 `라이브 캠 주소 갱신` → `Run workflow`를 1회 실행해 `YOUTUBE_API_KEY` 시크릿 및 실제 API 응답을 검증한다.
2. 로컬(`python3 -m http.server 8787`) 또는 GitHub Pages/Cloudflare Pages에서 PC·iPhone·Android·Safari·Firefox로 직접 써 보고, 특히 첫 문 열기 시 iPhone 소리 여부를 확인한다.
3. 공개 홍보 전 서비스 이름(`어디로든문 / Anywhere Door`) 변경 여부를 결정한다.

## 건드린 파일
- `.gitignore`, `index.html`, `styles.css`, `app.js`, `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`, `SPEC.md`, `AGENTS.md`, `.ai/`

## 결정한 것과 이유
- `C01-A`: 플레이어 가시 100%, 덮개 0개, 최초 닫힌 화면 유튜브 요청 0건(지연 초기화).
- `C02-A`: HTML 수집 제거, 공식 YouTube Data API v3(`x-goog-api-key`, `maxResults=50`).
- 시작 화면 분홍 문(고정 문틀 + 2단 패널 + 둥근 금색 손잡이, 외곽 1px `#B84D6F` 대비 4.41:1). 캐릭터·로고 없음.
- `app.js`의 `soundBlocked`, `onPaused`의 `isLive()` 조건, `loadYouTubeApi`의 `window.YT` 초기화, `forCurrentCam`의 빈 ID 차단 유지.

- 캠은 150개 이하로 유지한다. `search.list` 무료 한도가 하루 100회이고 갱신이 하루 2회라, 스크립트가 실행당 50회(재시도 포함)로 제한한다. 같은 채널은 한 번만 검색한다.
- 검색은 목록 순서대로 한다. 영구 종료된 채널이 50개 이상 쌓이면 뒤쪽 캠이 검색되지 못하니, `kept`가 계속 많으면 죽은 캠을 뺀다.
- 캠을 뺄 때 기준: 점검 안내·홍보 화면, 큰 광고나 QR, 사람이 가까이 찍히는 화면, 화질을 확인할 수 없는 검은 화면.

## 막힌 것 / 물어볼 것
- 실제 `YOUTUBE_API_KEY` 실행 결과 및 iPhone 실기기 소리 확인 대기.
