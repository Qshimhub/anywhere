# 프로젝트 규칙

## 이 프로젝트는
- 시작 화면에 문 하나만 서 있고, 열면 전 세계 실시간 풍경이 완전 랜덤으로 펼쳐지며, '문 닫기'를 눌렀다 다시 열면 다른 풍경이 나오는 무료 공개 웹 서비스입니다.

## 확정 디자인
- `시안.html` 02번 에디토리얼 갤러리 + 02번 갤러리 잉크
- 색상 (60/30/10): 바탕 `#F5F4F0`, 보조 `#E2DFD7`, 강조 `#141414`
- 시작 화면 문: 분홍 문짝 `#EE7FA1`(위 큰 패널 + 아래 작은 패널), 문틀 `#D96B8C`, 깊이 테두리 `#B84D6F`, 둥근 금색 손잡이 `#F2C96B`. 캐릭터·원작 로고·상표는 넣지 않습니다.
- 모서리: 직각 `0px` (문손잡이만 원형)
- 서체: 도시·나라 이름 `Instrument Serif` + `Noto Serif KR` (명조), '문 닫기 / Close' 버튼 `Pretendard` (고딕, 굵기 700)
- 레이아웃 체계: Material 3 폭 기준 (Compact/Medium/Expanded/Large/Extra-large, 4px 간격, 44×44px 이상 터치 영역)

## 기술 스택
- 정적 HTML / CSS / JavaScript
- YouTube IFrame Player API (외부 날씨·위치 API 없음, 운영비 0원)
- Node.js 라이브 ID 자동 갱신 스크립트 (`scripts/refresh-cams.mjs`, 공식 YouTube Data API v3) + GitHub Actions 워크플로 (`.github/workflows/refresh-cams.yml`)

## 실행 방법
- 설치: 별도 패키지 설치 없음 (Node.js 내장 기능 사용)
- 개발 서버: 프로젝트 루트에서 `python3 -m http.server 8787` 실행 후 `http://localhost:8787` 접속
- 라이브 캠 ID 갱신 점검: `YOUTUBE_API_KEY=발급받은_키 node scripts/refresh-cams.mjs --dry-run --json` (키 발급 방법은 키 없이 실행하면 나옵니다)

## 운영 주의사항
- `YOUTUBE_API_KEY`는 환경 변수와 GitHub Actions 시크릿(저장소 Settings > Secrets and variables > Actions)에만 둡니다. 코드, 문서, 커밋에 넣지 않습니다. `.env`와 `.env.*`는 `.gitignore`로 커밋을 막아 두었습니다. 시크릿이 없으면 갱신 작업은 종료 코드 2로 실패합니다.
- 공개 저장소에서 60일간 활동이 없으면 GitHub Actions 예약 실행이 자동으로 꺼집니다. Actions 화면에서 마지막 실행 시각을 가끔 확인하고, 꺼졌으면 "라이브 캠 주소 갱신" 워크플로를 다시 켭니다.

## 규칙
- `SPEC.md`의 "만들지 않을 것"을 추가하지 않습니다 (시작 화면 글자·로고 금지, 열린 화면에 '문 닫기' 외 추가 버튼 금지, 날씨·거리·현지 시각·부가 설명 금지).
- `시안.html`을 수정하거나 삭제하지 않습니다.
- 유튜브 정책을 지킵니다. 플레이어 위에 아무것도 덮지 않고, 자르지 않고, 200×200px보다 작게 하지 않으며, 문이 닫힌 동안 재생하지 않습니다. 유튜브 웹페이지를 자동 수집하지 않습니다.
- 캠을 추가할 때는 `data/cams.json`에 `channelId`(`UC...`)를 함께 넣고, `titleMatch`는 다른 지역 방송이 걸리지 않을 만큼 좁게 정합니다.
- `~/ai-hub/reference/UI규칙.md` 및 `~/ai-hub/reference/엔지니어링.md`를 준수합니다.

## 참고 문서
- `SPEC.md`
- `시안.html`
