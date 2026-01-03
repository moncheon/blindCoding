/**
 * 음성 컨트롤러
 *
 * 음성 인식 → LLM 해석 → 실행 → TTS 피드백의 전체 파이프라인 관리
 * 거미줄 레이아웃과 2-depth 접근의 핵심 컨트롤러
 */

import { VoiceCommand, ParsedCommand, CommandAction, SpiderDirection } from './types';
import { spiderLayout, SPIDER_LAYOUTS, LAYOUT_FEATURES } from './spider-layout';
import { speechRecognition } from '../voice/speech-recognition';
import { tts, say, announce } from '../voice/text-to-speech';
import { commandParser } from '../agent/command-parser';
import { codeMapper } from '../mapping/code-mapper';
import { errorMapper } from '../mapping/error-mapper';
import { historyMapper } from '../mapping/history-mapper';

export type ActionHandler = (
  command: ParsedCommand,
  context: VoiceControllerContext
) => Promise<string>;

export interface VoiceControllerContext {
  currentLayout: SpiderDirection;
  currentFile: string | null;
  currentLine: number;
  isListening: boolean;
}

/**
 * 음성 컨트롤러 클래스
 */
export class VoiceController {
  private context: VoiceControllerContext;
  private customHandlers: Map<string, ActionHandler> = new Map();
  private isProcessing = false;

  constructor() {
    this.context = {
      currentLayout: SpiderDirection.CENTER,
      currentFile: null,
      currentLine: 0,
      isListening: false,
    };

    this.setupSpeechRecognition();
  }

  private setupSpeechRecognition(): void {
    // 음성 명령 수신
    speechRecognition.onCommand(async (command) => {
      if (command.transcript === '__WAKE__') {
        announce('네, 말씀하세요');
        return;
      }

      await this.handleVoiceCommand(command);
    });

    speechRecognition.onStart(() => {
      this.context.isListening = true;
    });

    speechRecognition.onEnd(() => {
      this.context.isListening = false;
    });

    speechRecognition.onError((error) => {
      console.error('음성 인식 오류:', error);
      say('음성 인식 오류가 발생했습니다', 'high');
    });
  }

  /**
   * 음성 인식 시작
   */
  start(): void {
    if (!speechRecognition.isSupported()) {
      announce('이 브라우저는 음성 인식을 지원하지 않습니다');
      return;
    }

    speechRecognition.start();
    announce('음성 인식을 시작합니다. 블라인드 코딩이라고 말해주세요');
  }

  /**
   * 음성 인식 중지
   */
  stop(): void {
    speechRecognition.stop();
    announce('음성 인식을 중지합니다');
  }

  /**
   * 항상 듣기 모드 설정
   */
  setAlwaysListening(always: boolean): void {
    speechRecognition.setAlwaysAwake(always);
    if (always) {
      say('항상 듣기 모드를 활성화했습니다');
    } else {
      say('항상 듣기 모드를 비활성화했습니다');
    }
  }

  /**
   * 음성 명령 처리
   */
  async handleVoiceCommand(command: VoiceCommand): Promise<void> {
    if (this.isProcessing) {
      say('처리 중입니다. 잠시 기다려주세요', 'normal');
      return;
    }

    this.isProcessing = true;

    try {
      // 1. 명령 해석
      const parsed = await commandParser.parse(command);

      if (!parsed) {
        say('명령을 이해하지 못했습니다. 다시 말씀해주세요', 'high');
        return;
      }

      // 2. 명령 실행
      const feedback = await this.executeCommand(parsed);

      // 3. 피드백 제공
      say(feedback);

      // 4. 기록 추가
      commandParser.addRecentCommand(command.transcript);
    } catch (error) {
      console.error('명령 처리 오류:', error);
      say('명령 처리 중 오류가 발생했습니다', 'high');
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * 해석된 명령 실행
   */
  private async executeCommand(command: ParsedCommand): Promise<string> {
    const { targetLayout, targetFeature, action, parameters } = command;

    // 커스텀 핸들러 체크
    const customHandler = targetFeature
      ? this.customHandlers.get(targetFeature)
      : null;

    if (customHandler) {
      return customHandler(command, this.context);
    }

    // 기본 액션 처리
    switch (action) {
      case CommandAction.NAVIGATE:
        return this.handleNavigate(targetLayout);

      case CommandAction.EXECUTE:
        return this.handleExecute(targetLayout, targetFeature);

      case CommandAction.READ:
        return this.handleRead(targetLayout, targetFeature);

      case CommandAction.LIST:
        return this.handleList(targetLayout);

      case CommandAction.SEARCH:
        return this.handleSearch(targetLayout, parameters);

      case CommandAction.HELP:
        return this.handleHelp(targetLayout);

      default:
        return '알 수 없는 명령입니다';
    }
  }

  // =====================================================
  // 액션 핸들러들
  // =====================================================

  private handleNavigate(direction: SpiderDirection): string {
    const layout = spiderLayout.navigateTo(direction);
    this.context.currentLayout = direction;
    commandParser.setCurrentLayout(direction);

    return `${layout.name}로 이동했습니다. ${layout.description}`;
  }

  private async handleExecute(
    direction: SpiderDirection,
    featureId?: string
  ): Promise<string> {
    // 레이아웃 이동
    if (direction !== this.context.currentLayout) {
      spiderLayout.navigateTo(direction);
      this.context.currentLayout = direction;
    }

    if (!featureId) {
      return `${SPIDER_LAYOUTS[direction].name}입니다. 어떤 기능을 실행할까요?`;
    }

    // 기능 찾기
    const features = LAYOUT_FEATURES[direction];
    const feature = features.find((f) => f.id === featureId);

    if (!feature) {
      return `${featureId} 기능을 찾을 수 없습니다`;
    }

    // 기능 실행
    await feature.action();
    return `${feature.name} 실행했습니다`;
  }

  private handleRead(
    direction: SpiderDirection,
    featureId?: string
  ): string {
    switch (direction) {
      case SpiderDirection.CENTER:
        // 에디터 내용 읽기
        return this.readEditorContent(featureId);

      case SpiderDirection.SOUTH_EAST:
        // 에러 읽기
        return this.readErrors(featureId);

      case SpiderDirection.SOUTH:
        // 히스토리 읽기
        return this.readHistory(featureId);

      default:
        const layout = SPIDER_LAYOUTS[direction];
        const features = LAYOUT_FEATURES[direction];
        return `${layout.name}의 기능: ${features.map((f) => f.name).join(', ')}`;
    }
  }

  private readEditorContent(featureId?: string): string {
    // 실제 구현에서는 에디터 API 연동
    switch (featureId) {
      case 'editor-current-line':
        return `현재 줄: ${this.context.currentLine}번째 줄`;
      case 'editor-current-function':
        const mapping = codeMapper.findByLine(
          this.context.currentFile || '',
          this.context.currentLine
        );
        if (mapping) {
          return codeMapper.describeMapping(mapping);
        }
        return '현재 위치에 함수가 없습니다';
      default:
        return codeMapper.describeSummary();
    }
  }

  private readErrors(featureId?: string): string {
    switch (featureId) {
      case 'error-current':
        const current = errorMapper.getCurrent();
        if (current) {
          return errorMapper.describeError(current);
        }
        return '현재 에러가 없습니다';
      case 'error-list':
        return errorMapper.describeSummary();
      default:
        return errorMapper.describeSummary();
    }
  }

  private readHistory(featureId?: string): string {
    switch (featureId) {
      case 'history-list':
        return historyMapper.describeSummary();
      default:
        return historyMapper.describeCurrentState();
    }
  }

  private handleList(direction: SpiderDirection): string {
    switch (direction) {
      case SpiderDirection.CENTER:
        const funcs = codeMapper.getFunctions();
        return `함수 ${funcs.length}개: ${funcs.slice(0, 5).map((f) => f.detail.name).join(', ')}`;

      case SpiderDirection.SOUTH_EAST:
        return errorMapper.describeSummary();

      case SpiderDirection.SOUTH:
        const recent = historyMapper.getRecent(5);
        return `최근 기록: ${recent.map((e) => e.description).join(', ')}`;

      default:
        const layout = SPIDER_LAYOUTS[direction];
        const features = LAYOUT_FEATURES[direction];
        return `${layout.name}의 기능 ${features.length}개: ${features.map((f) => f.name).join(', ')}`;
    }
  }

  private handleSearch(
    direction: SpiderDirection,
    parameters?: Record<string, unknown>
  ): string {
    const query = parameters?.query as string;
    if (!query) {
      return '검색어를 말씀해주세요';
    }

    switch (direction) {
      case SpiderDirection.NORTH_EAST:
        const results = codeMapper.searchByName(query);
        if (results.length === 0) {
          return `${query}에 대한 검색 결과가 없습니다`;
        }
        return `${query} 검색 결과 ${results.length}개: ${results.slice(0, 3).map((r) => r.detail.name).join(', ')}`;

      default:
        return '검색을 실행합니다';
    }
  }

  private handleHelp(direction: SpiderDirection): string {
    const layout = SPIDER_LAYOUTS[direction];
    const features = LAYOUT_FEATURES[direction];

    let help = `${layout.name} 도움말. `;
    help += `${layout.description} `;
    help += `사용 가능한 기능: ${features.map((f) => f.name).join(', ')}`;

    return help;
  }

  // =====================================================
  // 커스텀 핸들러 등록
  // =====================================================

  /**
   * 특정 기능에 대한 커스텀 핸들러 등록
   */
  registerHandler(featureId: string, handler: ActionHandler): void {
    this.customHandlers.set(featureId, handler);
  }

  // =====================================================
  // 키보드 단축키 처리
  // =====================================================

  /**
   * 키보드 이벤트 처리
   */
  handleKeyboard(event: KeyboardEvent): void {
    // Escape: 중앙(에디터)으로
    if (event.key === 'Escape') {
      const layout = spiderLayout.goToCenter();
      this.context.currentLayout = SpiderDirection.CENTER;
      say(layout.description);
      return;
    }

    // Tab: 시계 방향 다음 레이아웃
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      const layout = spiderLayout.nextClockwise();
      this.context.currentLayout = spiderLayout.getCurrentDirection();
      say(`${layout.name}: ${layout.description}`);
      return;
    }

    // Shift+Tab: 반시계 방향
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      const layout = spiderLayout.nextCounterClockwise();
      this.context.currentLayout = spiderLayout.getCurrentDirection();
      say(`${layout.name}: ${layout.description}`);
      return;
    }

    // F1: 현재 레이아웃 도움말
    if (event.key === 'F1') {
      event.preventDefault();
      const help = this.handleHelp(this.context.currentLayout);
      say(help);
      return;
    }
  }

  // =====================================================
  // 상태 조회
  // =====================================================

  getContext(): VoiceControllerContext {
    return { ...this.context };
  }

  getCurrentLayoutInfo(): { name: string; description: string; features: string[] } {
    const layout = spiderLayout.getCurrentLayout();
    const features = spiderLayout.getCurrentFeatures();

    return {
      name: layout.name,
      description: layout.description,
      features: features.map((f) => f.name),
    };
  }
}

// 싱글톤 인스턴스
export const voiceController = new VoiceController();
