/**
 * 음성 인식 모듈
 *
 * Web Speech API를 사용하여 음성을 텍스트로 변환
 * 한국어 지원, 연속 인식 모드
 */

import { VoiceCommand } from '../core/types';

export interface SpeechRecognitionConfig {
  language: string;           // 인식 언어 (ko-KR)
  continuous: boolean;        // 연속 인식
  interimResults: boolean;    // 중간 결과 반환
  maxAlternatives: number;    // 대안 결과 수
}

export type SpeechEventHandler = (command: VoiceCommand) => void;
export type ErrorHandler = (error: Error) => void;

/**
 * 음성 인식 매니저
 */
export class SpeechRecognitionManager {
  private recognition: SpeechRecognition | null = null;
  private isListening = false;
  private config: SpeechRecognitionConfig;

  private onCommandHandlers: SpeechEventHandler[] = [];
  private onErrorHandlers: ErrorHandler[] = [];
  private onStartHandlers: (() => void)[] = [];
  private onEndHandlers: (() => void)[] = [];

  // 웨이크 워드 설정
  private wakeWords = ['블라인드', '코딩', '명령'];
  private isAwake = false;
  private wakeTimeout: ReturnType<typeof setTimeout> | null = null;
  private awakeDuration = 10000; // 10초간 깨어있음

  constructor(config?: Partial<SpeechRecognitionConfig>) {
    this.config = {
      language: 'ko-KR',
      continuous: true,
      interimResults: false,
      maxAlternatives: 3,
      ...config,
    };

    this.initializeRecognition();
  }

  private initializeRecognition(): void {
    // 브라우저 호환성 체크
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: typeof SpeechRecognition })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition })
        .webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      console.error('Speech Recognition API를 지원하지 않는 브라우저입니다.');
      return;
    }

    this.recognition = new SpeechRecognitionAPI();
    this.recognition.lang = this.config.language;
    this.recognition.continuous = this.config.continuous;
    this.recognition.interimResults = this.config.interimResults;
    this.recognition.maxAlternatives = this.config.maxAlternatives;

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.recognition) return;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.onStartHandlers.forEach((handler) => handler());
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.onEndHandlers.forEach((handler) => handler());

      // 연속 인식 모드에서 자동 재시작
      if (this.config.continuous) {
        setTimeout(() => this.start(), 100);
      }
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[event.results.length - 1];

      if (result.isFinal) {
        const transcript = result[0].transcript.trim();
        const confidence = result[0].confidence;

        // 웨이크 워드 체크
        if (this.checkWakeWord(transcript)) {
          this.wake();
          return;
        }

        // 깨어있을 때만 명령 처리
        if (this.isAwake) {
          const command: VoiceCommand = {
            transcript,
            confidence,
            timestamp: new Date(),
          };

          this.onCommandHandlers.forEach((handler) => handler(command));
          this.resetWakeTimeout();
        }
      }
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const error = new Error(`Speech recognition error: ${event.error}`);
      this.onErrorHandlers.forEach((handler) => handler(error));

      // 네트워크 에러가 아니면 자동 재시작
      if (event.error !== 'network' && event.error !== 'not-allowed') {
        setTimeout(() => this.start(), 1000);
      }
    };
  }

  private checkWakeWord(transcript: string): boolean {
    const normalized = transcript.toLowerCase();
    return this.wakeWords.some((word) => normalized.includes(word.toLowerCase()));
  }

  private wake(): void {
    this.isAwake = true;
    this.resetWakeTimeout();

    // 깨어남 피드백 (외부에서 TTS 연결)
    const wakeEvent: VoiceCommand = {
      transcript: '__WAKE__',
      confidence: 1.0,
      timestamp: new Date(),
    };
    this.onCommandHandlers.forEach((handler) => handler(wakeEvent));
  }

  private resetWakeTimeout(): void {
    if (this.wakeTimeout) {
      clearTimeout(this.wakeTimeout);
    }
    this.wakeTimeout = setTimeout(() => {
      this.isAwake = false;
    }, this.awakeDuration);
  }

  /**
   * 음성 인식 시작
   */
  start(): void {
    if (this.recognition && !this.isListening) {
      try {
        this.recognition.start();
      } catch (e) {
        // 이미 시작된 경우 무시
      }
    }
  }

  /**
   * 음성 인식 중지
   */
  stop(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  /**
   * 수동으로 깨우기 (버튼 등)
   */
  manualWake(): void {
    this.wake();
  }

  /**
   * 즉시 명령 수신 모드 (웨이크 워드 없이)
   */
  setAlwaysAwake(always: boolean): void {
    this.isAwake = always;
    if (always && this.wakeTimeout) {
      clearTimeout(this.wakeTimeout);
      this.wakeTimeout = null;
    }
  }

  /**
   * 웨이크 워드 설정
   */
  setWakeWords(words: string[]): void {
    this.wakeWords = words;
  }

  /**
   * 깨어있는 시간 설정 (ms)
   */
  setAwakeDuration(duration: number): void {
    this.awakeDuration = duration;
  }

  // 이벤트 핸들러 등록
  onCommand(handler: SpeechEventHandler): void {
    this.onCommandHandlers.push(handler);
  }

  onError(handler: ErrorHandler): void {
    this.onErrorHandlers.push(handler);
  }

  onStart(handler: () => void): void {
    this.onStartHandlers.push(handler);
  }

  onEnd(handler: () => void): void {
    this.onEndHandlers.push(handler);
  }

  // 상태 조회
  getIsListening(): boolean {
    return this.isListening;
  }

  getIsAwake(): boolean {
    return this.isAwake;
  }

  isSupported(): boolean {
    return this.recognition !== null;
  }
}

// 싱글톤 인스턴스
export const speechRecognition = new SpeechRecognitionManager();
