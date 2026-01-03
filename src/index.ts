/**
 * BlindCoding IDE
 *
 * 시각장애인 개발자를 위한 음성 기반 접근성 IDE
 *
 * 핵심 구조:
 * - 거미줄(Spider Web) 레이아웃: 중앙에서 8개 방향으로 기능 배치
 * - 2-Depth 접근: 음성 명령 최대 2번으로 모든 기능 도달
 * - LLM 기반 명령 해석: 자연어를 구조화된 명령으로 변환
 */

// Core
export * from './core/types';
export * from './core/spider-layout';
export * from './core/voice-controller';

// Voice
export * from './voice/speech-recognition';
export * from './voice/text-to-speech';

// Agent
export * from './agent/command-parser';

// Mapping
export * from './mapping/code-mapper';
export * from './mapping/error-mapper';
export * from './mapping/history-mapper';
