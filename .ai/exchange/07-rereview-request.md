# 전체 독립 재검수 요청: C01-A · C02-A · 분홍 문 · .gitignore

## 목적
`C01-A`(유튜브 플레이어 정책 준수), `C02-A`(공식 YouTube Data API v3 전환), 분홍 어디로든문 디자인, `.gitignore`, `maxResults=50`이 모두 반영된 현재 `HEAD` 상태를 읽기 전용으로 독립 재검수한다. 파일은 수정하지 않는다.

## 먼저 읽을 파일
- `SPEC.md`, `AGENTS.md`, `.gitignore`
- `index.html`, `styles.css`, `app.js`
- `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`
- `.ai/exchange/05-policy-fix-result.md`, `.ai/exchange/06-pink-door-result.md`
- `/Users/bunwork/ai-hub/reference/UI규칙.md`, `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 검수 기준
1. **`C01-A` 완전 해결 여부:**
   - 모든 화면 폭(320~2560px)에서 플레이어 가시 면적 100% 및 최소 200×200px 충족 여부.
   - 플레이어 위 덮개(`.shield`, `.veil`, 도시명, 문짝 잔상 등) 0개 여부.
   - 문 닫힌 상태에서 재생/네트워크 요청 0, 닫힌 뒤 늦은 `PLAYING`/`BUFFERING` 즉시 정지/무음 차단.
   - 문 클릭 시점에 `player`/`cams.json` 미준비 시 정상 대기 후 재생, 열었다 닫았을 때 미재생 유지.
2. **`C02-A` 완전 해결 여부:**
   - HTML 스크래핑 코드(`ytInitialPlayerResponse`, `/live`, `/streams`, `oembed`, 위장 헤더) 잔존 여부 0.
   - 공식 YouTube Data API v3(`videos.list`, `search.list`, `maxResults=50`, `x-goog-api-key`) 정확성, 배치 처리, `channelId` 30개 유효성, `Dublin, Ireland` 오탐 방지, 일시 오류(`429`/`5xx`/`quotaExceeded`/네트워크)/중복/타 채널 거부, 키 미설정 종료 코드 2.
   - `.github/workflows/refresh-cams.yml` 시크릿 안전성 및 권한.
3. **분홍 문 디자인 & `UI규칙.md` R01~R13:**
   - 직각 문틀 + 2단 패널 + 둥근 금색 손잡이 비례/정렬/호버/키보드 포커스/모션 감소.
   - 열린 화면 `.sill` 하단 배치(좌측 명조 도시명, 우측 밑줄 `'문 닫기'`, 44×44px, 긴 한글 줄바꿈, 대비 4.5:1 이상).
   - 캐릭터·원작 로고 없음 (상표·이름 주의점은 메모 수준으로만 언급).
4. **회귀 및 보안:**
   - `M01`~`M05`, `S01`~`S02` 회귀 없음.
   - `.gitignore` 및 저장소 전체에 실제 API 키/비밀값/임시 파일 혼입 없음.
   - `엔지니어링.md` 위반(불필요한 주석, 죽은 코드, 과도한 추상화, 증상 가리기) 여부.

## 출력 형식 (한국어)
- 결론 한 줄 먼저.
- 심각도(`치명` / `중요` / `사소`)별로 `파일:줄`, 문제 장면/근거, 추천 수정 방향만 간결하게 작성.
- `치명`/`중요` 문제가 없으면 **"치명/중요 문제 없음"** 명시.
- 코드 전체를 다시 쓰지 않는다.
