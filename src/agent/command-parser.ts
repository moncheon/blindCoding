/**
 * LLM Agent 명령 해석기
 *
 * 자연어 음성 명령을 거미줄 레이아웃의 1-2 depth 명령으로 변환
 * OpenAI API 또는 로컬 LLM 사용
 */

import {
  VoiceCommand,
  ParsedCommand,
  CommandAction,
  SpiderDirection,
} from '../core/types';
import { SPIDER_LAYOUTS, LAYOUT_FEATURES } from '../core/spider-layout';

export interface LLMConfig {
  provider: 'openai' | 'local' | 'anthropic';
  apiKey?: string;
  model: string;
  baseUrl?: string;
  temperature: number;
  maxTokens: number;
}

/**
 * 시스템 프롬프트: LLM이 명령을 해석하는 방법 정의
 */
const SYSTEM_PROMPT = `당신은 시각장애인 개발자를 위한 IDE 음성 명령 해석기입니다.

## 거미줄 레이아웃 구조

IDE는 거미줄 형태로 8개 방향 + 중앙으로 구성됩니다:

| 방향 | 레이아웃 | 별칭 |
|------|----------|------|
| center | 에디터 | 코드, 편집기, 메인 |
| north | 파일 | 파일 탐색기, 폴더, 프로젝트 |
| north-east | 검색 | 찾기, 서치 |
| east | 디버거 | 디버그, 실행, 브레이크포인트 |
| south-east | 에러 | 문제, 오류, 경고 |
| south | 히스토리 | 기록, 최근, 되돌리기 |
| south-west | 깃 | Git, 버전, 커밋 |
| west | 터미널 | 콘솔, 쉘, 명령어 |
| north-west | 설정 | 옵션, 환경설정 |

## 2-Depth 접근

1st Depth: 레이아웃 선택 (예: "에디터", "디버거")
2nd Depth: 해당 레이아웃의 기능 (예: "현재 함수", "다음 에러")

## 사용자 명령 해석 규칙

1. 레이아웃만 언급: action=navigate, 해당 레이아웃으로 이동
   예: "에디터" → navigate to center
   예: "터미널 열어" → navigate to west

2. 기능만 언급: 현재 레이아웃에서 기능 실행
   예: "다음 함수" → execute next-function in current layout

3. 레이아웃 + 기능: 해당 레이아웃의 기능 실행
   예: "디버거 실행" → execute start in east
   예: "에러 다음" → execute next in south-east

4. 정보 요청: action=read
   예: "현재 줄 읽어줘" → read current-line
   예: "에러 뭐야" → read error-list

5. 목록 요청: action=list
   예: "파일 목록" → list files in north
   예: "변수들" → list variables in east (debug)

6. 검색 요청: action=search
   예: "함수 검색" → search symbol in north-east

7. 도움 요청: action=help
   예: "뭐 할 수 있어?" → help for current layout

## 출력 형식

반드시 아래 JSON 형식으로 응답하세요:
{
  "targetLayout": "방향 (center, north, east 등)",
  "targetFeature": "기능 ID (없으면 null)",
  "action": "navigate | execute | read | list | search | help",
  "parameters": { "추가 파라미터": "값" },
  "confidence": 0.0-1.0,
  "explanation": "해석 설명 (한글)"
}`;

/**
 * 명령 해석기 클래스
 */
export class CommandParser {
  private config: LLMConfig;
  private context: ParserContext;

  constructor(config: Partial<LLMConfig> = {}) {
    this.config = {
      provider: 'openai',
      model: 'gpt-4o-mini',
      temperature: 0.1,
      maxTokens: 500,
      ...config,
    };

    this.context = {
      currentLayout: SpiderDirection.CENTER,
      recentCommands: [],
      openFiles: [],
      currentFile: null,
    };
  }

  /**
   * 음성 명령 해석
   */
  async parse(command: VoiceCommand): Promise<ParsedCommand | null> {
    // 1. 먼저 빠른 로컬 매칭 시도
    const quickMatch = this.tryQuickMatch(command.transcript);
    if (quickMatch) {
      return quickMatch;
    }

    // 2. LLM 호출
    try {
      const response = await this.callLLM(command.transcript);
      return this.parseResponse(response);
    } catch (error) {
      console.error('LLM 호출 실패:', error);
      return null;
    }
  }

  /**
   * 빠른 로컬 매칭 (LLM 호출 없이)
   */
  private tryQuickMatch(transcript: string): ParsedCommand | null {
    const normalized = transcript.toLowerCase().trim();

    // 레이아웃 직접 매칭
    for (const [direction, layout] of Object.entries(SPIDER_LAYOUTS)) {
      if (
        layout.name.toLowerCase() === normalized ||
        layout.aliases.some((a) => a.toLowerCase() === normalized)
      ) {
        return {
          targetLayout: direction as SpiderDirection,
          action: CommandAction.NAVIGATE,
        };
      }
    }

    // 현재 레이아웃의 기능 매칭
    const currentFeatures = LAYOUT_FEATURES[this.context.currentLayout];
    for (const feature of currentFeatures) {
      if (
        feature.name.toLowerCase() === normalized ||
        feature.aliases.some((a) => a.toLowerCase() === normalized)
      ) {
        return {
          targetLayout: this.context.currentLayout,
          targetFeature: feature.id,
          action: CommandAction.EXECUTE,
        };
      }
    }

    // "레이아웃 + 기능" 패턴 매칭
    for (const [direction, layout] of Object.entries(SPIDER_LAYOUTS)) {
      const layoutWords = [layout.name.toLowerCase(), ...layout.aliases.map((a) => a.toLowerCase())];

      for (const word of layoutWords) {
        if (normalized.includes(word)) {
          // 레이아웃 찾음, 기능 찾기
          const remaining = normalized.replace(word, '').trim();
          const features = LAYOUT_FEATURES[direction as SpiderDirection];

          for (const feature of features) {
            const featureWords = [
              feature.name.toLowerCase(),
              ...feature.aliases.map((a) => a.toLowerCase()),
            ];
            if (featureWords.some((fw) => remaining.includes(fw) || fw.includes(remaining))) {
              return {
                targetLayout: direction as SpiderDirection,
                targetFeature: feature.id,
                action: CommandAction.EXECUTE,
              };
            }
          }

          // 기능 없이 레이아웃만
          return {
            targetLayout: direction as SpiderDirection,
            action: CommandAction.NAVIGATE,
          };
        }
      }
    }

    // 특수 명령어
    if (normalized.includes('도움') || normalized.includes('헬프')) {
      return {
        targetLayout: this.context.currentLayout,
        action: CommandAction.HELP,
      };
    }

    if (normalized.includes('목록') || normalized.includes('리스트')) {
      return {
        targetLayout: this.context.currentLayout,
        action: CommandAction.LIST,
      };
    }

    return null;
  }

  /**
   * LLM API 호출
   */
  private async callLLM(transcript: string): Promise<string> {
    const contextInfo = this.buildContextInfo();

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: contextInfo },
      { role: 'user', content: `사용자 명령: "${transcript}"` },
    ];

    if (this.config.provider === 'openai') {
      return this.callOpenAI(messages);
    } else if (this.config.provider === 'anthropic') {
      return this.callAnthropic(messages);
    } else {
      return this.callLocalLLM(messages);
    }
  }

  private buildContextInfo(): string {
    return `
현재 컨텍스트:
- 현재 레이아웃: ${SPIDER_LAYOUTS[this.context.currentLayout].name} (${this.context.currentLayout})
- 현재 파일: ${this.context.currentFile || '없음'}
- 열린 파일: ${this.context.openFiles.join(', ') || '없음'}
- 최근 명령: ${this.context.recentCommands.slice(-3).join(', ') || '없음'}

현재 레이아웃에서 사용 가능한 기능:
${LAYOUT_FEATURES[this.context.currentLayout]
  .map((f) => `- ${f.name} (${f.id}): ${f.description}`)
  .join('\n')}
`;
  }

  private async callOpenAI(
    messages: Array<{ role: string; content: string }>
  ): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      }),
    });

    const data = await response.json();
    return data.choices[0].message.content;
  }

  private async callAnthropic(
    messages: Array<{ role: string; content: string }>
  ): Promise<string> {
    const systemMessage = messages.find((m) => m.role === 'system')?.content || '';
    const userMessages = messages.filter((m) => m.role !== 'system');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.config.model,
        system: systemMessage,
        messages: userMessages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        max_tokens: this.config.maxTokens,
      }),
    });

    const data = await response.json();
    return data.content[0].text;
  }

  private async callLocalLLM(
    messages: Array<{ role: string; content: string }>
  ): Promise<string> {
    const baseUrl = this.config.baseUrl || 'http://localhost:11434';

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: false,
      }),
    });

    const data = await response.json();
    return data.message.content;
  }

  private parseResponse(response: string): ParsedCommand | null {
    try {
      // JSON 추출 (마크다운 코드 블록 처리)
      let jsonStr = response;
      const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }

      const parsed = JSON.parse(jsonStr.trim());

      return {
        targetLayout: parsed.targetLayout as SpiderDirection,
        targetFeature: parsed.targetFeature || undefined,
        action: parsed.action as CommandAction,
        parameters: parsed.parameters,
      };
    } catch (error) {
      console.error('응답 파싱 실패:', error);
      return null;
    }
  }

  /**
   * 컨텍스트 업데이트
   */
  updateContext(updates: Partial<ParserContext>): void {
    this.context = { ...this.context, ...updates };
  }

  setCurrentLayout(layout: SpiderDirection): void {
    this.context.currentLayout = layout;
  }

  addRecentCommand(command: string): void {
    this.context.recentCommands.push(command);
    if (this.context.recentCommands.length > 10) {
      this.context.recentCommands.shift();
    }
  }

  /**
   * API 키 설정
   */
  setApiKey(key: string): void {
    this.config.apiKey = key;
  }
}

interface ParserContext {
  currentLayout: SpiderDirection;
  recentCommands: string[];
  openFiles: string[];
  currentFile: string | null;
}

// 싱글톤 인스턴스
export const commandParser = new CommandParser();
