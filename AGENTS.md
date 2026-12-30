# 프로젝트 규칙

## 이 프로젝트는
- 시작 화면에 문 하나만 서 있고, 열면 전 세계 실시간 풍경이 완전 랜덤으로 펼쳐지며, '문 닫기'를 눌렀다 다시 열면 다른 풍경이 나오는 무료 공개 웹 서비스입니다.

## 확정 디자인
- `시안.html` 02번 에디토리얼 갤러리 + 02번 갤러리 잉크
- 색상 (60/30/10): 바탕 `#F5F4F0`, 보조 `#E2DFD7`, 강조 `#141414`
- 모서리: 직각 `0px`
- 서체: 도시·나라 이름 `Instrument Serif` + `Noto Serif KR` (명조), '문 닫기 / Close' 버튼 `Pretendard` (고딕, 굵기 700)
- 레이아웃 체계: Material 3 폭 기준 (Compact/Medium/Expanded/Large/Extra-large, 4px 간격, 44×44px 이상 터치 영역)

## 기술 스택
- 정적 HTML / CSS / JavaScript
- YouTube IFrame Player API (외부 날씨·위치 API 없음, 운영비 0원)
- Node.js 라이브 ID 자동 갱신 스크립트 (`scripts/refresh-cams.mjs`) + GitHub Actions 워크플로 (`.github/workflows/refresh-cams.yml`)

## 실행 방법
- 설치: 별도 패키지 설치 없음 (Node.js 내장 기능 사용)
- 개발 서버: 프로젝트 루트에서 `python3 -m http.server 8787` 실행 후 `http://localhost:8787` 접속
- 라이브 캠 ID 갱신 점검: `node scripts/refresh-cams.mjs --dry-run --json`

## 규칙
- `SPEC.md`의 "만들지 않을 것"을 추가하지 않습니다 (시작 화면 글자·로고 금지, 열린 화면에 '문 닫기' 외 추가 버튼 금지, 날씨·거리·현지 시각·부가 설명 금지).
- `시안.html`을 수정하거나 삭제하지 않습니다.
- `~/ai-hub/reference/UI규칙.md` 및 `~/ai-hub/reference/엔지니어링.md`를 준수합니다.

## 참고 문서
- `SPEC.md`
- `시안.html`
