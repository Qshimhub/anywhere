# 최종 검수 보고서: 어디로든문 첫 완제품
작성: 2026-12-30, Gemini (Neon High)
대상 커밋: `531ee64` (`app.js`, `styles.css`, `index.html`, `data/cams.json`, `scripts/refresh-cams.mjs`, `.github/workflows/refresh-cams.yml`)

## 종합 판정
- **로컬 실행·체험 기준: 통과.**
  - `SPEC.md`의 02번 에디토리얼 갤러리 + 02번 갤러리 잉크 디자인(`#F5F4F0` / `#E2DFD7` / `#141414`, 직각 0px, 명조 도시명, 고딕 '문 닫기') 및 초단순 반복 루프와 일치합니다.
  - `UI규칙.md` R01~R13 및 `엔지니어링.md` 원칙을 준수합니다.
  - GPT 6.3 Astra Medium 독립 검수에서 지적된 기술 버그 7건(`M01`~`M05`, `S01`~`S02`)의 수정 코드를 직접 대조 확인했으며, `03-fix-result.md`의 실측·모의 검증 통과 근거가 일관됩니다.
- **인터넷 공개 배포 기준: 조건부 보류.**
  - 유튜브 정책·약관과 충돌하는 2건(`C01`, `C02`)에 대한 사용자 방향 결정이 선행되어야 합니다.

## 검수 대조 요약
| 항목 | 상태 | 근거 |
|---|---|---|
| M01 초기 `cams.json` 실패 복구 | 해결 | `untilSuccess(loadCams)` / `untilSuccess(loadYouTubeApi)` 분리, 플레이어 20초 `readyTimer` + 재생성(`app.js`) |
| M02 실패 건너뛰기 시 직전 풍경 재선택 | 해결 | `lastShown`과 `current` 분리 후 모두 제외(`app.js`) |
| M03 전체 실패 / 자동재생 차단 폭주 | 해결 | 10→20→30초 백오프, 빈 목록 오류 처리, 무음 차단 시 `waitForGesture()`(`app.js`) |
| M04 이전 방송의 늦은 이벤트 덮어쓰기 | 해결 | `forCurrentCam` video_id 대조 + `onPaused`의 `isLive()` 조건으로 지연 일시정지 방어(`app.js`) |
| M05 다른 지역 방송 오탐 교체 | 해결 | oEmbed `author_url` 대조, `usedIds` 중복 방지, 일시 오류(`429`/`5xx`/해석 실패) `kept` 처리(`scripts/refresh-cams.mjs`) |
| S01 부분 실패 경고 | 해결 | `summary.failedCount`, 30% 이상 `kept` 시 `warning` 출력 및 stderr 경고(`scripts/refresh-cams.mjs`) |
| S02 모션 감소 시 로딩 상태 전달 | 해결 | `.frame` `aria-busy` 상태 동기화(`index.html`, `app.js`) |
| C01 유튜브 플레이어 정책 충돌 | 사용자 결정 대기 | 영상 위 도시명, `.shield` 터치 차단막, 닫힌 문 뒤 자동재생, 모바일 상하 확대 잘라내기 |
| C02 HTML 페이지 수집 방식 | 사용자 결정 대기 | `ytInitialPlayerResponse` 정규식 추출 vs 공식 YouTube Data API v3 또는 수동 관리 |

## 추가 관찰 (비차단)
- `data/cams.json`의 더블린 캠 `titleMatch`는 현재 `"Dublin"`이며, 같은 채널(`@earthcam`)이 `Dublin, Ohio`를 방송할 가능성까지 막으려면 `"Dublin, Ireland"`로 좁히는 것을 권장합니다.
- GitHub Actions 예약 실행(`.github/workflows/refresh-cams.yml`)은 공개 저장소에서 60일간 활동이 없으면 자동 비활성화되므로, 운영 시 Actions 화면에서 주기적 확인이 필요합니다(`S03`).

## 미검증 항목
- iPhone·Android 실기기(특히 iPhone 소리 자동 켜짐)
- Safari, Firefox, 실제 스피커 출력, 실제 스크린 리더 동작
- 광고가 재생될 때의 화면 및 오류 복구
- GitHub Actions 실제 예약 실행
