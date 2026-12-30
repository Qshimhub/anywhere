# 검수 지적 수정 요청: 어디로든문

## 목적
GPT 6.3 Astra Medium 독립 검수(`.ai/exchange/02-review-result.md`)에서 확인된 기술 버그(`M01`~`M05`, `S01`~`S02`)를 수정하고 재검증한다.
(참고: `C01` 화면 구조 변경 및 `C02` 공식 YouTube Data API 전환은 사용자 결정이 필요한 정책 사항이므로 이번 수정 범위에서 제외하고, 현재 확정된 `SPEC.md` 02번 디자인과 무키 무료 구조를 유지한다.)

## 먼저 읽을 파일
- `.ai/exchange/02-review-result.md`
- `app.js`, `index.html`, `styles.css`
- `scripts/refresh-cams.mjs`, `data/cams.json`
- `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 수정할 항목 (전부 실제 코드로 재확인된 지적)
1. **M01 — 초기 `cams.json` 요청 실패 시 영구 대기 (`app.js`)**
   - `loadYouTubeApi()` Promise를 1회만 생성해 재사용(이미 `window.YT?.Player`가 있으면 즉시 resolve)하고, `loadCams()` 실패 시에만 백오프 후 데이터 요청을 재시도한다.
   - `YT.Player` 생성 후 `onReady` 미도착 대비 타임아웃도 안전하게 처리하되, 중복 플레이어 생성을 막는다.

2. **M02 — 실패 캠 건너뛰기 시 직전 풍경 재선택 (`app.js`)**
   - `lastShown`(사용자에게 실제로 보여준 캠, 열린 상태에서 재생 성공 시 갱신)과 `current`(현재 로드/준비 중인 캠)를 분리한다.
   - 다음 캠 선택 시 `lastShown`과 `current`를 함께 제외한다(후보가 1개뿐인 예외 상황은 안전하게 허용).

3. **M03 — 전체 캠 실패 / 자동재생 차단 시 무한 재시도 & 빈 목록 오류 (`app.js`)**
   - `cams.length === 0`이면 에러 없이 재시도 대기(또는 안전하게 문 화면 유지).
   - 한 바퀴 모든 캠이 실패하면 즉시 `failed.clear()`로 폭주하지 말고 점진적 대기(예: 10s → 20s → 30s 상한) 후 다시 시도하며, 그동안 무한 네트워크 폭주를 막는다.
   - 무음 `playVideo()`까지 차단되면(`onAutoplayBlocked` 반복 등) 다음 사용자 동작(문 열기/클릭)까지 자동 재호출을 멈춘다.

4. **M04 — 이전 방송의 늦은 이벤트가 현재 상태를 덮어씀 (`app.js`)**
   - `onPlaying`, `onStateChange`, `onError`에서 `player.getVideoData?.()?.video_id`를 `current?.videoId`와 대조하고(또는 영상 전환 시 단조 증가 토큰/요청 ID 체크, 단 `getVideoData().video_id`가 빈 문자열일 때만 보수적으로 처리), 현재 요청과 다른 이전 방송의 이벤트는 무시한다.
   - 특히 `onError`가 이미 전환된 새 캠을 잘못 `failed` 처리하거나, 늦은 `PLAYING`이 준비되지 않은 새 캠의 가림막을 걷고 `place`를 덮어쓰지 않도록 막는다.

5. **M05 — `scripts/refresh-cams.mjs` 다른 지역 방송 오탐 교체 및 일시 오류 구분**
   - 교체 후보 검증 시 `videoDetails.channelId` 또는 `oEmbed.author_url`을 기존 정상 채널 식별자(또는 `channelHandle`/`channelUrl`)와 대조해 다른 채널 방송으로 교체되지 않게 한다.
   - 저장 전 전체 목록 내 `videoId` 중복 여부를 검사해 중복 교체를 막는다.
   - 기존 영상의 네트워크 오류/5xx/파싱 실패 등 일시적 오류와 실제 방송 종료(`playabilityStatus` 비OK 또는 `isLiveNow === false`)를 구분해, 일시 오류 때는 엉뚱한 대체 탐색으로 바로 빠지지 않고 `kept`로 둔다.
   - `data/cams.json`의 기존 채널 소유 관계 검증이 필요하면 확인 후 필요한 최소 메타(`channelId`)를 추가해도 된다. (단, 현재 정상 동작 중인 30개 캠을 깨뜨리지 말고 검증 통과 필수.)

6. **S01 — 부분 실패 경고 (`scripts/refresh-cams.mjs`)**
   - JSON/일반 출력에 `failedCount` / 경고 필드를 포함하고, `kept`가 전체의 일정 비율 이상(예: 30% 이상)이면 stderr에 경고를 출력한다(전부 실패 시 기존처럼 exit 1 유지).

7. **S02 — 모션 감소 환경 로딩 상태 전달 (`index.html`, `styles.css`, `app.js`)**
   - 시각적 미니멀리즘(`SPEC.md`)을 깨지 않는 선에서 `frame` 또는 `room`에 `aria-busy="true"/"false"`를 정확히 토글해 스크린 리더가 로딩 상태를 알 수 있게 한다.

## 하지 말 것
- `C01` (도시명 이동, `.shield` 제거, `.stage` 확대 제거, 문 뒤 미리 재생 제거) 변경 금지 — 사용자 결정 대기 중.
- `C02` (YouTube Data API v3 전환) 변경 금지 — 사용자 결정 대기 중.
- `SPEC.md`의 "만들지 않을 것" 추가 금지, `시안.html` 수정 금지.
- 불필요한 코드 주석 추가 금지 (`엔지니어링.md` 준수).
- `git push` 금지.

## 검증 요구사항
- `M01`~`M04` 각각을 실제 재현 시나리오(Playwright 또는 Node 시뮬레이션)로 **수정 후 통과**했는지 직접 실행해 확인.
- 실제 Chrome/Playwright로 기본 10회 반복 루프·키보드·한/영 전환·레이아웃 회귀 없음 확인.
- `M05` 잘못된 타 채널 `Dublin, Ohio` 모의 응답 주입 시 **교체 거부** 확인 + 실제 `node scripts/refresh-cams.mjs --dry-run --json` 통과 확인.
- 수정 사항을 로컬 커밋(`git commit`, 한국어 메시지)으로 남긴다(푸시 금지).

## 결과를 쓸 위치
- `.ai/exchange/03-fix-result.md` (목표 / 바꾼 것 / 확인한 것 / 근거 / 남은 것 형식)
