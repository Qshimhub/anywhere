# 정책 준수 수정 요청: C01-A 및 C02-A 반영

## 목적
사용자가 확정한 **C01-A (유튜브 플레이어 정책 100% 준수)** 및 **C02-A (공식 YouTube Data API v3 전환)**를 반영하고, `dublin` `titleMatch` 보강 및 `SPEC.md`·`AGENTS.md` 동기화까지 마친다.

## 먼저 읽을 파일
- `SPEC.md`, `AGENTS.md`, `index.html`, `styles.css`, `app.js`
- `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`
- `.ai/exchange/02-review-result.md` (C01, C02 항목), `.ai/exchange/04-final-audit.md`
- `/Users/bunwork/ai-hub/reference/UI규칙.md`, `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 할 일

### 1. C01-A — 유튜브 플레이어 정책 100% 준수 + 02번 에디토리얼 갤러리 유지 (`index.html`, `styles.css`, `app.js`)
- **플레이어 위 덮개 완전 제거:**
  - `.shield`(투명 터치 차단막), `.stage`의 `inert`, 플레이어 위 `.veil` 가림막을 모두 제거한다.
  - `.place`(도시·나라 이름)를 영상 위에서 빼내어 하단 `.sill` 여백 **좌측**으로 이동한다 (`#141414` 먹색 명조 `Instrument Serif` + `Noto Serif KR`, 우측 `'문 닫기' / 'Close'` 버튼은 `flex-shrink: 0` + 44×44px 이상 터치 영역 유지, 긴 한글에서도 버튼과 겹치지 않게 줄바꿈 처리).
- **플레이어 100% 온전한 노출 (잘라내기 금지):**
  - `.stage`의 `+160px` 상하 확대와 `object-fit: cover`식 과도한 크롭을 제거한다.
  - 16:9 플레이어 전체(100%)가 `#F5F4F0` 갤러리 액자 안에서 잘림 없이 온전히 보이도록 배치한다(데스크톱에서는 최대 폭/높이에 맞춰 크게 채우고, 모바일 세로 화면에서도 `#F5F4F0` 갤러리 벽 한가운데 직각 `0px` 16:9 프레임으로 깔끔하게 배치).
- **문 클릭 시점 재생 시작 (문 닫힌 상태 재생 금지):**
  - 시작 화면(닫힌 문)에서는 영상을 미리 재생하지 않는다(대기 상태, 모바일 데이터 0).
  - 사용자가 문을 클릭(또는 Enter/Space)하면 문이 열리면서 그때 다음 랜덤 캠을 선택해 `loadVideoById()` + `unMute()`로 재생을 시작한다(사용자 제스처 직결; 브라우저가 소리를 막으면 무음 폴백).
  - `'문 닫기'` 클릭 시 즉시 `mute()` + `stopVideo()`(닫힌 상태에서는 재생되지 않음)하고 문 화면으로 복귀한다.
  - 문이 닫힌 상태에서 늦은 `PLAYING` 이벤트가 도착해도 소리를 켜거나 재생을 이어가지 않도록 차단한다.
  - 문 클릭 시점에 아직 `cams.json`이나 `player`가 준비 중이면 대기했다가 준비 완료 시 바로 선택·재생한다(닫혀 있으면 재생하지 않음).
  - 로딩 중에는 플레이어를 가리지 않고 `.frame`의 배경(`#E2DFD7`)과 `aria-busy="true"`만 유지하며, 재생 시작(`PLAYING`) 시 `aria-busy="false"` 및 `.place` 표시.
  - 기존 수정(`M01`~`M04`, `S02`: 초기 `cams.json`/API 분리 재시도, `lastShown` 중복 방지, 전체 실패 10→20→30초 백오프, `forCurrentCam` 늦은 이벤트 차단, `onPaused` `isLive()` 가드, `prefers-reduced-motion`)을 새 흐름에서도 깨뜨리지 않고 유지한다.

### 2. C02-A — 공식 YouTube Data API v3 전환 (`data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`)
- **`data/cams.json` 보강:**
  - 30개 캠 모두에 공식 유튜브 채널 고유 ID(`channelId`, `UC...` 형태)를 추가한다.
  - `dublin` 캠의 `titleMatch`를 실제 현재 더블린 라이브 제목과 대조해 `"Dublin, Ireland"` 등 미국 `Dublin, Ohio`를 걸러내는 값으로 좁힌다.
- **`scripts/refresh-cams.mjs` 전면 전환 (HTML 수집 완전 제거):**
  - `ytInitialPlayerResponse` 파싱, `/live`·`/streams` HTML 스크래핑 코드, 브라우저 `user-agent`/`SOCS` 쿠키 헤더를 **완전히 삭제**한다.
  - 환경 변수 `YOUTUBE_API_KEY`를 사용해 공식 **YouTube Data API v3**만 호출한다:
    1. `https://www.googleapis.com/youtube/v3/videos?part=snippet,status,liveStreamingDetails&id=...`로 현재 `cams.json`의 모든 `videoId`(최대 50개씩 배치, 30개 = **단 1회 호출, 1유닛**)를 한 번에 점검한다.
       - 정상 기준: `status.embeddable === true`, `status.privacyStatus === 'public'`, `snippet.liveBroadcastContent === 'live'` (및 `liveStreamingDetails?.actualStartTime && !liveStreamingDetails?.actualEndTime`), `snippet.channelId === cam.channelId`.
    2. 정상 판정되지 않은(방송 종료/비공개/임베드 불가) 캠에 한해서만 `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=<channelId>&eventType=live&type=video&maxResults=15`로 해당 채널의 활성 라이브 후보를 찾고, 후보 ID들을 `videos.list`로 재검증해 `embeddable === true`, `privacyStatus === 'public'`, `liveBroadcastContent === 'live'`, `channelId` 일치, `titleMatch` 일치, 목록 내 `videoId` 중복 없음(`usedIds`)을 모두 만족하는 방송으로 교체한다.
    3. `429`/`5xx`/네트워크 오류/할당량 초과(`quotaExceeded`) 등 일시 오류는 방송 종료로 오해하지 않고 `kept`(`failed: true`)로 보존하며, `YOUTUBE_API_KEY` 미설정 시 종료 코드 2와 함께 발급·설정 안내를 명확히 출력한다. (단, `--help`는 키 없이도 동작.)
    4. 기존 `--dry-run`, `--json`, `--help`, 30% 이상 `kept` 경고(`S01`), 원자적 저장(`.tmp` + `rename`)을 모두 유지한다.
- **`.github/workflows/refresh-cams.yml` 업데이트:**
  - `env: YOUTUBE_API_KEY: ${{ secrets.YOUTUBE_API_KEY }}` 연결.
  - 시크릿 미등록 시 명확히 실패하도록 유지.

### 3. 문서 동기화 (`SPEC.md`, `AGENTS.md`)
- `SPEC.md`의 `화면 흐름과 고른 모양`, `데이터와 기술`, `완료 기준`, `심사에서 정한 것`을 `C01-A` 및 `C02-A` 확정 내용에 맞게 간결히 갱신한다.
- `AGENTS.md` 실행 방법 및 주의사항(`YOUTUBE_API_KEY` 환경변수, GitHub Actions 60일 무활동 시 자동 비활성화 유의 `S03`)을 반영한다.

### 4. 직접 실행 검증
- 로컬 서버 + Playwright(Chrome)로 실제 유튜브 재생 확인:
  - 320·360·600·768·1440·2560px에서 플레이어 가시 면적 **100%** 확인, 플레이어 위 덮개 요소 **0개** 확인, 문 닫힌 상태 재생 안 됨 확인.
  - 문 열기 → 재생 → 문 닫기 → 다시 열기 10회 연속 반복(직전 중복 0, 페이지 오류 0), 빠른 연타, 한·영 전환, 키보드 Tab/Enter/Space, 모션 감소, `.sill` 긴 한글 줄바꿈 및 44×44px 터치 영역, 대비 4.5:1 이상 확인.
  - `M01`~`M04` 회귀 테스트 + 새 상태 전이(닫힌 상태에서 늦은 `PLAYING` 도착 시 정지/무음 유지, 문 클릭 시점에 `player` 미준비 후 준비 완료 시 재생) 확인.
- `scripts/refresh-cams.mjs`:
  - `YOUTUBE_API_KEY` 미설정 시 종료 코드 2 확인, `--help` 확인.
  - 로컬 모의 YouTube Data API v3 서버로 `videos.list` 배치 정상(30/30), 종료 캠 `search.list` + `videos.list` 교체, 타 채널 거부, 중복 ID 거부, `Dublin, Ohio` 거부, `429`/`5xx`/`quotaExceeded` `kept`, 30% 이상 경고, 파일 원자적 저장을 전부 직접 실행해 검증한다.
  - 실제 Google API 키가 없으므로 실 API 호출은 "미검증"으로 정직하게 표기한다.
- 로컬 커밋(`git commit`, 한국어 메시지), 푸시 금지.

## 하지 말 것
- `시안.html` 수정·삭제 금지.
- 불필요한 코드 주석 추가 금지 (`엔지니어링.md`).
- 가짜 API 키 삽입 금지, `git push` 금지.
- HTML 스크래핑 코드(`ytInitialPlayerResponse`, `/live`, `/streams`, `oembed` 우회)를 남겨두지 않는다.

## 결과를 쓸 위치
- `.ai/exchange/05-policy-fix-result.md` (목표 / 바꾼 것 / 확인한 것 / 근거 / 남은 것)
