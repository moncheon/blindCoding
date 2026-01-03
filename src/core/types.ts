/**
 * BlindCoding IDE 핵심 타입 정의
 *
 * 거미줄(Spider Web) 구조:
 * - 중앙(CENTER)에서 시작
 * - 8개 방향으로 레이아웃 배치 (시계방향)
 * - 각 레이아웃 내 2-depth로 모든 기능 접근
 */

// =====================================================
// 거미줄 방향 (시계 방향, 12시부터)
// =====================================================
export enum SpiderDirection {
  NORTH = 'north',           // 12시: 파일 탐색기
  NORTH_EAST = 'north-east', // 1시30분: 검색
  EAST = 'east',             // 3시: 디버거
  SOUTH_EAST = 'south-east', // 4시30분: 에러/문제
  SOUTH = 'south',           // 6시: 히스토리
  SOUTH_WEST = 'south-west', // 7시30분: Git
  WEST = 'west',             // 9시: 터미널
  NORTH_WEST = 'north-west', // 10시30분: 설정
  CENTER = 'center',         // 중앙: 에디터
}

// =====================================================
// 레이아웃 태그 - 1st Depth (음성 명령 1회)
// =====================================================
export interface LayoutTag {
  id: string;
  direction: SpiderDirection;
  name: string;                    // 한글 이름 (음성 인식용)
  aliases: string[];               // 별칭들 (다양한 음성 표현)
  description: string;             // 설명 (TTS용)
  shortcut?: string;               // 키보드 단축키
}

// =====================================================
// 기능 속성 - 2nd Depth (음성 명령 2회로 도달)
// =====================================================
export interface FeatureAttribute {
  id: string;
  parentLayoutId: string;          // 상위 레이아웃
  name: string;                    // 기능 이름
  aliases: string[];               // 별칭들
  action: () => void | Promise<void>;  // 실행할 동작
  description: string;             // TTS 설명
  category: FeatureCategory;       // 분류
}

export enum FeatureCategory {
  NAVIGATION = 'navigation',       // 이동
  ACTION = 'action',               // 실행
  INFO = 'info',                   // 정보 조회
  EDIT = 'edit',                   // 편집
}

// =====================================================
// 코드 매핑 - 코드를 음성으로 접근하기 위한 구조
// =====================================================
export interface CodeMapping {
  id: string;

  // 1st Depth 분류 기준
  classification: CodeClassification;

  // 2nd Depth 세부 정보
  detail: CodeDetail;

  // 실제 위치 정보
  location: CodeLocation;
}

export enum CodeClassification {
  BY_LOCATION = 'location',        // 위치별 (파일, 라인)
  BY_FUNCTION = 'function',        // 함수명별
  BY_MODULE = 'module',            // 모듈/클래스별
  BY_TYPE = 'type',                // 유형별 (변수, 함수, 클래스)
  BY_ERROR = 'error',              // 에러별
  BY_RECENT = 'recent',            // 최근 편집순
}

export interface CodeDetail {
  name: string;                    // 식별 이름
  type: 'function' | 'class' | 'variable' | 'import' | 'export' | 'comment';
  line: number;
  endLine?: number;
  signature?: string;              // 함수 시그니처
  docstring?: string;              // 문서화 문자열
}

export interface CodeLocation {
  filePath: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
}

// =====================================================
// 에러 매핑
// =====================================================
export interface ErrorMapping {
  id: string;

  // 1st Depth
  classification: ErrorClassification;

  // 에러 정보
  severity: 'error' | 'warning' | 'info' | 'hint';
  message: string;
  code?: string;                   // 에러 코드

  // 위치
  location: CodeLocation;

  // 관련 정보
  source: string;                  // lint, typescript, runtime 등
  quickFix?: QuickFix[];
}

export enum ErrorClassification {
  BY_SEVERITY = 'severity',        // 심각도별
  BY_FILE = 'file',                // 파일별
  BY_TYPE = 'type',                // 에러 유형별 (syntax, type, runtime)
  BY_SOURCE = 'source',            // 소스별 (ESLint, TypeScript 등)
}

export interface QuickFix {
  title: string;
  action: () => Promise<void>;
}

// =====================================================
// 히스토리 매핑
// =====================================================
export interface HistoryEntry {
  id: string;
  timestamp: Date;
  type: HistoryType;
  description: string;
  location?: CodeLocation;

  // Undo/Redo 지원
  undo?: () => Promise<void>;
  redo?: () => Promise<void>;
}

export enum HistoryType {
  EDIT = 'edit',                   // 코드 편집
  NAVIGATION = 'navigation',       // 이동
  DEBUG = 'debug',                 // 디버그 동작
  FILE = 'file',                   // 파일 작업
  GIT = 'git',                     // Git 작업
}

// =====================================================
// 음성 명령 구조
// =====================================================
export interface VoiceCommand {
  transcript: string;              // 원본 음성 텍스트
  confidence: number;              // 인식 신뢰도
  timestamp: Date;

  // LLM이 해석한 결과
  parsed?: ParsedCommand;
}

export interface ParsedCommand {
  targetLayout: SpiderDirection;   // 1st depth 목표
  targetFeature?: string;          // 2nd depth 목표
  action: CommandAction;
  parameters?: Record<string, unknown>;
}

export enum CommandAction {
  NAVIGATE = 'navigate',           // 이동
  EXECUTE = 'execute',             // 실행
  READ = 'read',                   // 읽기 (TTS)
  LIST = 'list',                   // 목록 조회
  SEARCH = 'search',               // 검색
  HELP = 'help',                   // 도움말
}

// =====================================================
// 접근성 피드백
// =====================================================
export interface AccessibilityFeedback {
  type: 'tts' | 'sound' | 'haptic';
  content: string;
  priority: 'high' | 'normal' | 'low';
  interruptible: boolean;
}
