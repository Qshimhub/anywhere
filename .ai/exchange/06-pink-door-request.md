# 수정 요청: 분홍 어디로든문 디자인 + .gitignore + maxResults=50

## 목적
1. 시작 화면의 문을 **어디로든문 스타일의 분홍 문**으로 변경한다 (캐릭터·원작 로고·상표 사용 금지, 순수 문 조형만).
2. `.gitignore`를 추가해 `.env`, `.env.*`, `.DS_Store`, `*.tmp`가 실수로 커밋되지 않게 막는다.
3. `scripts/refresh-cams.mjs`의 `search.list` `maxResults`를 `15`에서 `50`으로 올린다 (할당량 동일, 동시 방송이 많은 채널 누락 방지).

## 먼저 읽을 파일
- `index.html`, `styles.css`, `app.js`, `scripts/refresh-cams.mjs`
- `SPEC.md`, `AGENTS.md`
- `/Users/bunwork/ai-hub/reference/UI규칙.md`, `/Users/bunwork/ai-hub/reference/엔지니어링.md`

## 할 일

### 1. 분홍 어디로든문 디자인 (`index.html`, `styles.css`)
- **배경:** `#F5F4F0` 오프화이트 벽 그대로 유지. 시작 화면에는 여전히 글자·로고·UI 0개(문만 배치).
- **문 조형 (직각 `0px` 문틀 + 2단 입체 패널 + 둥근 원형 손잡이):**
  - 바깥 문틀(프레임): 묵직한 분홍 문틀 (`#D96B8C` + 안쪽 깊이 테두리 `#B84D6F`).
  - 문짝(도어 리프): 분홍색 본체 (`#EE7FA1`) 안에 **상단 큰 직사각 몰딩 패널 + 하단 작은 직사각 몰딩 패널** (은은한 안쪽 베벨 테두리로 입체감, 어디로든문 특유의 2단 패널 비례).
  - 문손잡이(도어 노브): 오른쪽 중간(`top: 52%`, `right: 12%` 근처)에 **둥근 골드/노란 원형 손잡이** (`border-radius: 50%`, `#F2C96B`, 입체 하이라이트/그림자, 뒤쪽 원형 받침판).
  - 문 여는 연출: 기존 왼쪽 경첩 기준 3D `rotateY(-90deg)` 연출 유지 (`prefers-reduced-motion` 존중).
  - `<link rel="icon">` SVG 파비콘도 분홍 문 + 둥근 금색 손잡이로 통일한다.
- **열린 화면 유지:** `C01-A` 정책 준수(플레이어 100% 온전 노출, 덮개 0개, 문 닫힌 상태 재생 0, 하단 `.sill` 좌측 명조 도시명 + 우측 밑줄 `'문 닫기'`).
- **주의:** `* { border-radius: 0; }` 규칙이 문손잡이 원형을 망가뜨리지 않도록 손잡이/받침판에 명시적으로 `border-radius: 50%` 적용.

### 2. `.gitignore` 생성
```
.env
.env.*
.DS_Store
*.tmp
```

### 3. `scripts/refresh-cams.mjs`
- `search.list`의 `maxResults`를 `'15'`에서 `'50'`으로 변경한다.

### 4. 문서 동기화
- `SPEC.md`와 `AGENTS.md`의 시작 화면 문 색상/조형 설명을 분홍 어디로든문 스타일로 업데이트하고, `.gitignore`(.env 보호)도 간단히 적는다.

## 검증
- Playwright(Chrome)로 320·360·768·1440·2560px에서:
  - 닫힌 분홍 문 화면(문틀·2단 패널·둥근 손잡이 정렬 및 넘침 없음, 스크린샷으로 직접 눈 확인)
  - 열린 화면(100% 플레이어 노출, 덮개 0개, 닫기 버튼 44×44px 이상)
  - 문 열기→닫기→재열기 반복, 키보드(Enter/Space), 모션 감소 정상 동작
- `scripts/refresh-cams.mjs` 모의 API 테스트로 `maxResults=50` 요청 파라미터 및 기존 동작 회귀 없음 확인.
- 로컬 커밋(`git commit`, 한국어 메시지), **푸시 금지**.

## 하지 말 것
- 도라에몽 캐릭터·원작 로고·상표 텍스트 삽입 금지.
- `C01-A` / `C02-A` 정책 준수 사항을 후퇴시키지 않는다.
- `시안.html` 수정·삭제 금지.
- 불필요한 코드 주석 추가 금지 (`엔지니어링.md`).
- `git push` 금지.

## 결과를 쓸 위치
- `.ai/exchange/06-pink-door-result.md` (목표 / 바꾼 것 / 확인한 것 / 근거 / 남은 것)
