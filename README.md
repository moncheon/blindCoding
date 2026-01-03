# BlindCoding IDE

시각장애인 개발자를 위한 음성 기반 접근성 IDE

## 핵심 설계 원칙

### 🕸️ 거미줄(Spider Web) 레이아웃

중앙(에디터)에서 시작해 8개 방향으로 기능이 배치됩니다:

```
        [12시: 파일]
  [10시30분: 설정]   [1시30분: 검색]
            \       /
  [9시: 터미널] — [중앙: 에디터] — [3시: 디버거]
            /       \
  [7시30분: Git]    [4시30분: 에러]
        [6시: 히스토리]
```

### 🎯 2-Depth 접근

**모든 기능에 최대 2번의 음성 명령으로 도달**

- **1st Depth**: 레이아웃 선택 (예: "에디터", "디버거", "에러")
- **2nd Depth**: 기능 실행 (예: "현재 함수", "다음 에러", "실행")

### 🤖 LLM 기반 명령 해석

자연스러운 음성 명령을 구조화된 동작으로 변환:

```
"다음 에러로 가줘" → { targetLayout: "south-east", action: "navigate", feature: "error-next" }
```

## 음성 명령 예시

| 명령 | 동작 |
|------|------|
| "블라인드" / "코딩" | 웨이크 워드 (명령 대기) |
| "에디터" | 에디터로 이동 |
| "현재 함수" | 현재 커서 위치의 함수 읽기 |
| "디버거 실행" | 디버깅 시작 |
| "다음 에러" | 다음 에러로 이동 |
| "에러 목록" | 모든 에러 읽기 |
| "되돌리기" | Undo |
| "깃 상태" | Git 상태 읽기 |

## 키보드 단축키

| 단축키 | 동작 |
|--------|------|
| `Tab` | 다음 레이아웃 (시계 방향) |
| `Shift+Tab` | 이전 레이아웃 (반시계 방향) |
| `Escape` | 중앙(에디터)으로 이동 |
| `F1` | 현재 레이아웃 도움말 |
| `Ctrl+Alt+V` | 음성 인식 토글 |
| `Ctrl+Alt+R` | 현재 내용 읽기 |

## 코드/에러/히스토리 매핑

코드를 보지 않고도 음성으로 탐색 가능:

### 분류 기준 (1st Depth)
- **위치별**: 파일 > 라인 순
- **함수별**: 함수명으로 접근
- **모듈별**: 클래스/모듈 단위
- **유형별**: 변수, 함수, 클래스 등
- **에러별**: 심각도, 파일, 소스별
- **시간별**: 최근 편집순

### 항목 접근 (2nd Depth)
```
"함수별" → "getUserData" → 해당 함수로 이동
"에러 심각도별" → "다음" → 다음 에러로 이동
```

## 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 모드 실행
npm run dev

# 빌드
npm run build

# 실행
npm start
```

## 기술 스택

- **Electron**: 데스크톱 앱 프레임워크
- **React + TypeScript**: UI
- **Web Speech API**: 음성 인식 및 TTS
- **OpenAI / Anthropic API**: LLM 명령 해석

## 프로젝트 구조

```
src/
├── core/
│   ├── types.ts           # 핵심 타입 정의
│   ├── spider-layout.ts   # 거미줄 레이아웃 시스템
│   └── voice-controller.ts # 음성 컨트롤러
├── voice/
│   ├── speech-recognition.ts  # 음성 인식
│   └── text-to-speech.ts      # TTS
├── agent/
│   └── command-parser.ts  # LLM 명령 해석기
├── mapping/
│   ├── code-mapper.ts     # 코드 매핑
│   ├── error-mapper.ts    # 에러 매핑
│   └── history-mapper.ts  # 히스토리 매핑
├── main/
│   ├── main.ts           # Electron 메인
│   └── preload.ts        # Preload 스크립트
└── renderer/
    ├── main.tsx          # React 앱
    ├── index.html        # HTML
    └── styles.css        # 스타일
```

## 접근성 기능

- 고대비 테마 기본 적용
- 모든 요소에 ARIA 레이블
- 스크린 리더 호환
- 키보드 완전 지원
- 음성 피드백 우선순위 큐

## 라이선스

MIT
