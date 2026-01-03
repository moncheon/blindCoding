/**
 * Text-to-Speech (TTS) 모듈
 *
 * 음성 합성으로 사용자에게 피드백 제공
 * 한국어 지원, 우선순위 기반 큐 관리
 */

import { AccessibilityFeedback } from '../core/types';

export interface TTSConfig {
  language: string;
  rate: number;          // 0.1 ~ 10 (기본 1)
  pitch: number;         // 0 ~ 2 (기본 1)
  volume: number;        // 0 ~ 1 (기본 1)
  voiceName?: string;    // 특정 음성 선택
}

interface QueuedSpeech {
  text: string;
  priority: 'high' | 'normal' | 'low';
  interruptible: boolean;
  onEnd?: () => void;
}

/**
 * TTS 매니저
 */
export class TextToSpeechManager {
  private synth: SpeechSynthesis;
  private config: TTSConfig;
  private queue: QueuedSpeech[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isSpeaking = false;
  private isPaused = false;
  private voices: SpeechSynthesisVoice[] = [];
  private selectedVoice: SpeechSynthesisVoice | null = null;

  constructor(config?: Partial<TTSConfig>) {
    this.synth = window.speechSynthesis;
    this.config = {
      language: 'ko-KR',
      rate: 1.2,         // 약간 빠르게 (접근성)
      pitch: 1,
      volume: 1,
      ...config,
    };

    this.loadVoices();
  }

  private loadVoices(): void {
    // 음성 목록은 비동기로 로드됨
    const loadVoiceList = () => {
      this.voices = this.synth.getVoices();
      this.selectDefaultVoice();
    };

    loadVoiceList();

    // Chrome에서는 이벤트로 음성 로드됨
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = loadVoiceList;
    }
  }

  private selectDefaultVoice(): void {
    // 한국어 음성 우선 선택
    const koreanVoice = this.voices.find(
      (voice) => voice.lang.startsWith('ko')
    );

    if (koreanVoice) {
      this.selectedVoice = koreanVoice;
    } else if (this.config.voiceName) {
      this.selectedVoice =
        this.voices.find((voice) => voice.name === this.config.voiceName) ||
        null;
    }
  }

  /**
   * 텍스트 읽기
   */
  speak(
    text: string,
    options?: {
      priority?: 'high' | 'normal' | 'low';
      interruptible?: boolean;
      onEnd?: () => void;
    }
  ): void {
    const priority = options?.priority ?? 'normal';
    const interruptible = options?.interruptible ?? true;

    const speech: QueuedSpeech = {
      text,
      priority,
      interruptible,
      onEnd: options?.onEnd,
    };

    // 높은 우선순위는 현재 음성 중단
    if (priority === 'high' && this.isSpeaking) {
      this.stop();
      this.queue.unshift(speech);
    } else {
      // 우선순위에 따라 큐에 삽입
      this.insertToQueue(speech);
    }

    this.processQueue();
  }

  private insertToQueue(speech: QueuedSpeech): void {
    if (speech.priority === 'high') {
      // 높은 우선순위는 앞에
      const firstNonHigh = this.queue.findIndex((s) => s.priority !== 'high');
      if (firstNonHigh === -1) {
        this.queue.push(speech);
      } else {
        this.queue.splice(firstNonHigh, 0, speech);
      }
    } else if (speech.priority === 'low') {
      // 낮은 우선순위는 뒤에
      this.queue.push(speech);
    } else {
      // 일반은 낮은 우선순위 앞에
      const firstLow = this.queue.findIndex((s) => s.priority === 'low');
      if (firstLow === -1) {
        this.queue.push(speech);
      } else {
        this.queue.splice(firstLow, 0, speech);
      }
    }
  }

  private processQueue(): void {
    if (this.isSpeaking || this.queue.length === 0) {
      return;
    }

    const speech = this.queue.shift()!;
    this.speakNow(speech);
  }

  private speakNow(speech: QueuedSpeech): void {
    const utterance = new SpeechSynthesisUtterance(speech.text);

    utterance.lang = this.config.language;
    utterance.rate = this.config.rate;
    utterance.pitch = this.config.pitch;
    utterance.volume = this.config.volume;

    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      speech.onEnd?.();
      this.processQueue();
    };

    utterance.onerror = (event) => {
      console.error('TTS Error:', event.error);
      this.isSpeaking = false;
      this.currentUtterance = null;
      this.processQueue();
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  /**
   * 접근성 피드백 읽기
   */
  speakFeedback(feedback: AccessibilityFeedback): void {
    if (feedback.type !== 'tts') return;

    this.speak(feedback.content, {
      priority: feedback.priority,
      interruptible: feedback.interruptible,
    });
  }

  /**
   * 현재 음성 중지
   */
  stop(): void {
    this.synth.cancel();
    this.isSpeaking = false;
    this.currentUtterance = null;
  }

  /**
   * 일시 정지
   */
  pause(): void {
    if (this.isSpeaking) {
      this.synth.pause();
      this.isPaused = true;
    }
  }

  /**
   * 재개
   */
  resume(): void {
    if (this.isPaused) {
      this.synth.resume();
      this.isPaused = false;
    }
  }

  /**
   * 큐 비우기
   */
  clearQueue(): void {
    this.queue = [];
  }

  /**
   * 읽기 속도 설정
   */
  setRate(rate: number): void {
    this.config.rate = Math.max(0.1, Math.min(10, rate));
  }

  /**
   * 속도 높이기
   */
  increaseRate(): void {
    this.setRate(this.config.rate + 0.2);
  }

  /**
   * 속도 낮추기
   */
  decreaseRate(): void {
    this.setRate(this.config.rate - 0.2);
  }

  /**
   * 음량 설정
   */
  setVolume(volume: number): void {
    this.config.volume = Math.max(0, Math.min(1, volume));
  }

  /**
   * 음성 선택
   */
  setVoice(voiceName: string): boolean {
    const voice = this.voices.find((v) => v.name === voiceName);
    if (voice) {
      this.selectedVoice = voice;
      return true;
    }
    return false;
  }

  /**
   * 사용 가능한 음성 목록
   */
  getAvailableVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }

  /**
   * 한국어 음성 목록
   */
  getKoreanVoices(): SpeechSynthesisVoice[] {
    return this.voices.filter((voice) => voice.lang.startsWith('ko'));
  }

  /**
   * 현재 설정 반환
   */
  getConfig(): TTSConfig {
    return { ...this.config };
  }

  /**
   * 상태 조회
   */
  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  getIsPaused(): boolean {
    return this.isPaused;
  }

  getQueueLength(): number {
    return this.queue.length;
  }
}

// 싱글톤 인스턴스
export const tts = new TextToSpeechManager();

// 편의 함수
export function say(text: string, priority?: 'high' | 'normal' | 'low'): void {
  tts.speak(text, { priority });
}

export function announce(text: string): void {
  tts.speak(text, { priority: 'high', interruptible: false });
}
