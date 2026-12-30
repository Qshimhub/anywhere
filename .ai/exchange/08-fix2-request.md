# 재검수 지적 수정 요청: I01~I04, S03~S05

## 목적
GPT 6.3 Astra Medium 전체 재검수(`.ai/exchange/07-rereview-result.md`)에서 확인된 중요 4건(`I01`~`I04`)과 사소 3건(`S03`~`S05`)을 수정·재검증·로컬 커밋한다.

## 먼저 읽을 파일
- `.ai/exchange/07-rereview-result.md`
- `index.html`, `styles.css`, `app.js`, `SPEC.md`
- `/Users/bunwork/ai-hub/reference/UI규칙.md`, `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 수정할 항목
1. **I01 — 높이가 낮은 화면(예: `640×240`)에서 플레이어 잘림 및 버튼 겹침 (`styles.css`)**
   - `640×240`에서 `.frame` 상단 `-6px` 잘림과 `.close` 10px 겹침이 재현됐다.
   - 높이가 부족한 화면에서는 `overflow-y: auto`로 세로 스크롤을 허용하고(일반 화면은 기존처럼 100dvh 고정/스크롤 없음), `.stage` / `.frame` / `.sill`이 절대 겹치거나 잘리지 않게 조정한다. (유튜브 최소 크기 200×200px 유지.)

2. **I02 — 닫힌 시작 화면에서 유튜브 네트워크 요청 발생 (`index.html`, `app.js`)**
   - `<link rel="preconnect" href="https://www.youtube.com">`를 제거한다.
   - 페이지 로드 시에는 `loadCams()`만 실행하고, **최초 문 클릭 시점**에 `loadYouTubeApi()` + `createPlayer()`를 지연 초기화해 시작 화면에서 유튜브 네트워크 요청이 **0건**이 되도록 한다.
   - (참고: 한 번 열린 뒤 닫았다 다시 열 때는 이미 만든 `player`를 재사용하고 `stopVideo()` / `mute()` 상태만 유지한다 — 기존 10회 반복 속도 유지.)

3. **I03 — 빈 영상 ID를 가진 늦은 이벤트가 새 방송 상태를 바꿈 (`app.js`)**
   - `forCurrentCam`에서 `videoId`가 비어 있는 이벤트가 `onPlaying`이나 `onError`로 들어가 새 방송을 성공/실패 처리하지 못하게 막는다.
   - 즉, `if (!current || !videoId || videoId !== current.videoId) return;`로 엄격히 확인한다. (만약 실제 유튜브가 빈 ID 오류를 보내더라도 기존 8초 `stallTimer`가 안전하게 다음 캠으로 복구한다.)

4. **I04 — 유튜브 API 준비 신호(`onYouTubeIframeAPIReady`) 누락 시 영구 로딩 (`app.js`)**
   - `loadYouTubeApi()`에 `READY_MS`(20초) 제한 시간을 둔다.
   - 이미 `window.YT?.Player`가 있으면 즉시 resolve해 재사용한다.
   - 시간 초과나 스크립트 오류 시 추가했던 `<script>` 요소를 정리하고 reject하여 `untilSuccess`가 안전하게 재시도하게 한다. 중복 호출로 여러 `<script>`가 쌓이지 않게 관리한다.

5. **S03 — 분홍 문 외곽 대비 3:1 확보 (`styles.css`)**
   - 기존 `#D96B8C` 문틀 색감과 안쪽 깊이 테두리 느낌은 살리면서, `.door` 바깥 경계에 1px `#B84D6F`(벽 `#F5F4F0` 대비 4.41:1) 테두리를 적용해 R12 비텍스트 대비 3:1 이상을 충족한다.

6. **S04 — 초기화 오류 로그 (`app.js`)**
   - `untilSuccess()`에서 최초 실패(또는 직전과 다른 오류)를 `console.error`로 남겨 개발자 콘솔에서 원인을 구분할 수 있게 한다. 사용자 화면에는 노출하지 않는다.

7. **S05 — `SPEC.md` 상단 상태 갱신 (`SPEC.md`)**
   - 맨 위 2줄을 현재 상태(구현·정책 반영 완료, 공개 전 최종 확인 및 API 키 실검증 대기)에 맞게 갱신한다.

## 검증 요구사항
- Playwright(Chrome):
  - `640×240`, `740×360`, `320×800`, `360×760`, `768×1024`, `1440×900`, `2560×1440`에서 플레이어 노출 100%, 잘림/겹침 0개 확인(특히 `640×240` 스크린샷/좌표 확인).
  - **최초 닫힌 시작 화면**에서 `youtube.com` / `googlevideo.com` / `ytimg.com` 네트워크 요청 **0건** 확인.
  - 문 열기 → 실제 유튜브 재생 → 문 닫기 → 다시 열기 10회 연속 반복(직전 중복 0, 페이지 오류 0, 닫은 뒤 정지 유지), 키보드(Enter/Space), 모션 감소 확인.
  - `I03` 모의 재현: 빈 `video_id`를 가진 늦은 `PLAYING` 및 `onError`가 현재 방송 상태를 변경하지 않고, 8초 타임아웃 복구는 정상 동작함을 확인.
  - `I04` 모의 재현: API 스크립트는 로드됐으나 `onYouTubeIframeAPIReady`가 안 오는 상황에서 20초 후 재시도하여 복구됨을 확인.
- 로컬 커밋(`git commit`, 한국어 메시지), **푸시 금지**.

## 하지 말 것
- `C01-A`, `C02-A`, 분홍 문 디자인을 후퇴시키지 않는다.
- `시안.html` 수정 금지.
- 불필요한 코드 주석 추가 금지 (`엔지니어링.md`).
- `git push` 금지.

## 결과를 쓸 위치
- `.ai/exchange/08-fix2-result.md` (목표 / 바꾼 것 / 확인한 것 / 근거 / 남은 것)
