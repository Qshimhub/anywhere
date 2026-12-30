# 인수인계 노트
마지막 작성: 2026-12-30, Claude (Opus 5.6)

## 목표
- `SPEC.md` 기준 어디로든문 첫 완제품 구현(Claude Opus 5.6 High) → 독립 검수(GPT 6.3 Astra Medium) → 지적 수정 → 최종 검수(Gemini Neon High).

## 지금 상태
- 독립 검수 지적 M01~M05, S01~S02 수정과 데스크톱 Chrome 검증 완료(`654c500`). 로컬 커밋만 했고 푸시·배포는 하지 않음.
- 상세 결과와 미검증 항목: `.ai/exchange/03-fix-result.md` (첫 구현은 `01-build-result.md`, 검수는 `02-review-result.md`)

## 한 것
- 화면(`index.html`, `styles.css`, `app.js`), 라이브 캠 30개(`data/cams.json`), 자동 갱신 스크립트와 워크플로.
- 장애 복구, 직전 풍경 중복 방지, 늦은 신호 무시, 갱신 스크립트의 채널·중복 확인과 부분 실패 경고.

## 다음 할 일
1. Gemini Neon High 최종 검수. 대상: `03-fix-result.md`와 `git diff dfc17b9 654c500`. 실행: `python3 -m http.server 8787` 후 `http://localhost:8787`.
2. 사용자 결정: `C01`(유튜브 약관과 화면 구조 충돌), `C02`(공식 YouTube Data API 전환). 결정 전에는 바꾸지 말 것.
3. 사용자가 직접 써 보고 불편한 점 말하기. iPhone 실기기에서 소리 확인 포함.

## 건드린 파일
- `index.html`, `styles.css`, `app.js`, `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`, `.ai/`

## 결정한 것과 이유
- 확정 시안: 02번 에디토리얼 갤러리 + 02번 갤러리 잉크 (사용자 선택).
- 오케스트레이션 구성: 작업자 Claude Opus 5.6 High, 검수자 GPT 6.3 Astra Medium, 최종검수 Gemini Neon High (사용자 지정).
- `cams.json`의 `titleMatch`: 한 채널이 여러 도시를 방송할 때 다른 도시 영상으로 바뀌는 것을 막는다.
- `soundBlocked`(`app.js`): 브라우저가 소리를 막을 때 켜기와 멈춤이 반복되는 것을 막는다. 지우지 말 것.
- `onPaused`(`app.js`)의 `isLive()` 조건: 이전 영상의 일시정지 신호가 새 영상 ID를 달고 늦게 오기 때문에 필요하다. 지우지 말 것.
- 교체할 영상의 주인은 oEmbed `author_url`과 `channelUrl`을 비교해 확인한다. 30개 모두 일치해 `channelId`는 추가하지 않았다.
- 영상 틀을 위아래 80px씩 크게 잡음(`styles.css`의 `.stage`): 유튜브 제목과 하단 버튼을 액자 밖으로 밀어낸다.

## 막힌 것 / 물어볼 것
- 유튜브 약관은 플레이어 위 덮개를 금지한다. 확정 명세의 차단막·도시 이름·문 뒤 재생이 해당될 수 있어, 공개 전에 사용자 결정이 필요하다.
