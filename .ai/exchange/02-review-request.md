# 독립 검수 요청: 어디로든문 첫 완제품

## 목적
Claude Opus 5.6 High가 구현한 어디로든문 첫 완제품(`dfc17b9`)을 읽기 전용으로 독립 검수한다. 파일은 수정하지 않는다.

## 먼저 읽을 파일
- `SPEC.md`
- `시안.html` (02번 에디토리얼 갤러리 + 02번 갤러리 잉크)
- `AGENTS.md`
- `index.html`, `styles.css`, `app.js`
- `data/cams.json`
- `scripts/refresh-cams.mjs`
- `.github/workflows/refresh-cams.yml`
- `.ai/exchange/01-build-result.md`
- `/Users/bunwork/ai-hub/reference/UI규칙.md`
- `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 검수 기준
1. **`SPEC.md` 일치 여부 및 범위 위반:** "만들지 않을 것" 혼입 여부, 닫힌 화면/열린 화면 요구사항 충족 여부, 유튜브 약관 관련 리스크(영상 위 도시명·터치 차단막·문 뒤 미리 재생·cover 잘라내기)의 현실적 영향 평가.
2. **디자인·UI규칙 R01~R13:** 02번 에디토리얼 갤러리(`#F5F4F0` / `#E2DFD7` / `#141414`, 직각 0px, 명조/고딕 서체) 일치 여부, 간격, 대비(4.5:1 이상), 44×44px 터치 영역, 320~2560px 반응형 cover 스케일링, 키보드 접근성, `prefers-reduced-motion`.
3. **상태 전이·동시성·YouTube API:** 문 열기→닫기→재열기 루프, 빠른 연타, 프리로딩 경쟁상태(race condition), 음소거/해제 및 `onAutoplayBlocked` 처리, `onError`/타임아웃(8초) 복구, 실패 캠 제외 후 전부 고갈됐을 때의 동작.
4. **`data/cams.json` 및 `scripts/refresh-cams.mjs` / 워크플로:** 데이터 구조, 중복/잘못된 핸들, `/live`·`/streams` 파싱 취약점, `titleMatch` 오탐·미탐, 타임아웃·부분 실패 시 안전성, 명령 인젝션·경로 문제, GitHub Actions 권한·스케줄·안전성.
5. **`엔지니어링.md` 준수:** 불필요한 주석, 죽은 코드, 과도한 추상화, 증상만 가리는 가드.

## 출력 형식 (한국어)
- 결론 한 줄 먼저.
- 심각도(`치명` / `중요` / `사소`)별로 묶어서 각 항목을 아래 형식으로 간결하게 작성:
  - `파일:줄` — 문제 요약
  - 발생 장면 / 근거
  - 추천 수정 방향
- `치명`/`중요` 문제가 없으면 **"치명/중요 문제 없음"**이라고 명시.
- 코드 전체를 다시 쓰지 않는다.
