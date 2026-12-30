# 수정 요청: 146개 캠 검수 지적 I01, I02, S01

## 목적
GPT 6.3 Astra Medium 검수(`.ai/exchange/11-cams-review-result.md`)에서 확인된 `scripts/refresh-cams.mjs` 운영 안전성 2건(`I01`, `I02`)과 `koh-samui` `titleMatch` 보강(`S01`)을 수정·검증·로컬 커밋한다.

## 먼저 읽을 파일
- `.ai/exchange/11-cams-review-result.md`
- `scripts/refresh-cams.mjs`, `data/cams.json`
- `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 수정할 항목
1. **I01 — `search.list` 할당량 예산 관리 + 채널 검색 결과 캐시 + `quotaExceeded` 즉시 중단 (`scripts/refresh-cams.mjs`)**
   - 실행당 `search.list` 최대 시도 횟수를 재시도까지 포함해 `MAX_SEARCH_CALLS = 50`(하루 2회 실행 = 100회 무료 한도 안)으로 제한한다.
   - 같은 `channelId`에 대한 `search.list` 및 해당 후보 `videos.list` 결과를 실행 내 `Map`에 캐시해 다중 캠 채널(EarthCam, afarTV 등)을 중복 검색하지 않는다.
   - 응답에서 `quotaExceeded` / `dailyLimitExceeded`가 감지되거나 검색 예산이 소진되면 남은 캠의 검색을 즉시 중단하고 `kept` 처리한다(단, 이미 교체 성공한 결과는 정상 반영·저장).
2. **I02 — 전체 실행 시간 제한 + 연속 네트워크 오류 조기 중단 (`scripts/refresh-cams.mjs`)**
   - 전체 실행 시간 예산 `MAX_RUN_MS = 12 * 60 * 1000`(12분, 워크플로 15분 타임아웃보다 여유)을 두고, 예산 초과 시 남은 캠은 `kept`로 두고 이미 확인·교체된 결과만 안전하게 저장한다.
   - 검색 단계에서 연속 네트워크 오류/타임아웃이 일정 횟수(예: 5회) 이어지면 남은 검색을 조기 중단하고 `kept` 처리한다.
3. **S01 — `koh-samui` `titleMatch` 구체화 (`data/cams.json`)**
   - `koh-samui` 항목의 `titleMatch`를 `"Crystal Bay"`에서 `"Crystal Bay Beach Resort PTZ"`로 좁힌다.

## 검증
- 로컬 모의 YouTube Data API v3 서버로 직접 실행해 아래를 확인한다:
  1. 146개 전체 정상(`videos.list` 3회, `search.list` 0회).
  2. 동일 `channelId`에 종료 캠 3개가 있을 때 `search.list` 1회만 호출하고 캐시 재사용으로 3개 모두 정확히 교체.
  3. 146개 전체 종료 + `quotaExceeded` → 검색이 중단되고(50회 이하) 기존 ID 보존 + 교체된 항목만 안전 저장.
  4. `MAX_SEARCH_CALLS` 도달 시(네트워크 재시도 포함) 검색 시도가 50회를 절대 초과하지 않음.
  5. 연속 네트워크 오류 5회 발생 시 조기 중단 및 기존 교체분 저장.
  6. 2·3번째 배치 503 시 전체 `kept`, 파일 미변경, 종료 코드 1.
  7. `koh-samui` 새 `titleMatch`가 기존 실제 제목과 매칭됨을 확인.
- 로컬 커밋(`git commit`, 한국어 메시지), **푸시 금지**.

## 하지 말 것
- `app.js`, `styles.css`, `index.html`, `시안.html` 수정 금지.
- 불필요한 코드 주석 추가 금지 (`엔지니어링.md`).
- `git push` 금지.

## 결과를 쓸 위치
- `.ai/exchange/12-cams-fix-result.md` (목표 / 바꾼 것 / 확인한 것 / 근거 / 남은 것)
