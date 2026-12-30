# 인수인계 노트
마지막 작성: 2026-12-30, Gemini (Neon High)

## 목표
- `SPEC.md` 기준 어디로든문 첫 완제품 구현(Claude Opus 5.6 High) → 독립 검수(GPT 6.3 Astra Medium) → 지적 수정 → 최종 검수(Gemini Neon High).

## 지금 상태
- 구현(`dfc17b9`) → 독립 검수(`02-review-result.md`) → 기술 버그 수정(`654c500`) → 최종 검수(`04-final-audit.md`) 완료.
- 로컬 실행·체험 기준 **통과**, 인터넷 공개 배포 기준 **조건부 보류**(`C01`, `C02` 사용자 결정 대기). 로컬 커밋만 완료, 푸시·배포 미진행.

## 한 것
- 화면(`index.html`, `styles.css`, `app.js`), 라이브 캠 30개(`data/cams.json`), 자동 갱신 스크립트(`scripts/refresh-cams.mjs`) 및 워크플로(`.github/workflows/refresh-cams.yml`).
- 검수 지적 `M01`~`M05`, `S01`~`S02` 수정 및 실측·모의 재검증.
- 최종 검수 보고서 작성(`.ai/exchange/04-final-audit.md`).

## 다음 할 일
1. 사용자가 로컬(`python3 -m http.server 8787` → `http://localhost:8787`)에서 직접 써 보고 불편한 점 피드백 + iPhone·Android 실기기 소리 확인.
2. 공개 배포 전 `C01`(유튜브 플레이어 정책: 액자 밖 명패·차단막·미리 재생) 및 `C02`(공식 YouTube Data API v3 전환 vs 수동/현행 유지) 결정 후 반영.
3. (선택) 더블린 `titleMatch`를 `"Dublin, Ireland"`로 좁히기, GitHub Actions 60일 무활동 자동 비활성화 유의.

## 건드린 파일
- `index.html`, `styles.css`, `app.js`, `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`, `.ai/`

## 결정한 것과 이유
- 확정 시안: 02번 에디토리얼 갤러리 + 02번 갤러리 잉크 (사용자 선택).
- 오케스트레이션 구성: 작업자 Claude Opus 5.6 High, 검수자 GPT 6.3 Astra Medium, 최종검수 Gemini Neon High (사용자 지정).
- `cams.json`의 `titleMatch`, `app.js`의 `soundBlocked`·`onPaused`의 `isLive()` 조건 유지 (오탐 교체·무한 차단·지연 일시정지 방어).

## 막힌 것 / 물어볼 것
- 공개 배포 전 사용자 결정 필요: `C01`(유튜브 플레이어 덮개·미리 재생 정책), `C02`(HTML 수집 vs 공식 API 키 발급).
