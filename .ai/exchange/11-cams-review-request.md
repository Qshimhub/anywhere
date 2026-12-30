# 독립 검수 요청: 146개 확장 캠 목록 및 다중 배치 갱신

## 목적
커밋 `c1d8ae1`에서 30개 → **146개(54개국·지역)**로 확장된 `data/cams.json`과 `scripts/refresh-cams.mjs`의 다중 배치(`>50`개) 동작 및 무료 API 할당량 안전성을 읽기 전용으로 독립 검수한다. 파일은 수정하지 않는다.

## 먼저 읽을 파일
- `data/cams.json`
- `scripts/refresh-cams.mjs`
- `.github/workflows/refresh-cams.yml`
- `SPEC.md`
- `.ai/exchange/10-expand-cams-result.md`

## 검수 기준
1. **`data/cams.json` 146개 전수 정합성:**
   - 필수 필드 8개(`id`, `cityKo`, `countryKo`, `cityEn`, `countryEn`, `channelUrl`, `channelId`, `titleMatch`, `videoId` — 총 9개 필드) 누락 0.
   - `id` 중복 0, `videoId` 중복 0, `channelId` 형식(`^UC[\w-]{22}$`) 일치, `channelUrl` 형식 일치.
   - 한글·영문 지명 심각한 오기/나라 오매칭 여부.
   - 동일 `channelId` 내 `titleMatch` 충돌·부분문자열 오탐 위험(예: 짧은 단어가 같은 채널의 다른 도시/방송과 겹치는지).
2. **`scripts/refresh-cams.mjs` 다중 배치(146개 = 3배치: 50, 50, 46) 안전성:**
   - 부분 배치 실패(2번째/3번째 배치 HTTP 503 등) 시 기존 ID 보존 및 파일 미변경.
   - 중복 교체 방지(`usedIds`).
   - `search.list` 하루 100회 무료 한도 초과 시 동작(기존 ID 유지, 비용 0원, 워크플로 15분 타임아웃 내 완료 여부).
3. **변경 범위 회귀 없음:**
   - `git diff --stat 3254e2c c1d8ae1`로 `app.js`, `styles.css`, `index.html`, `시안.html`, `scripts/refresh-cams.mjs`가 의도치 않게 변경되지 않았는지 확인.

## 출력 형식 (한국어)
- 결론 한 줄 먼저.
- 심각도(`치명` / `중요` / `사소`)별로 `파일:줄`, 문제/근거, 추천 수정 방향만 간결하게 작성.
- `치명`/`중요` 문제가 없으면 **"치명/중요 문제 없음"** 명시.
