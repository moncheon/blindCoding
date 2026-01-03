/**
 * 코드 매핑 시스템
 *
 * 코드를 거미줄 구조로 매핑하여 음성으로 2-depth 접근 가능하게 함
 * 1st depth: 분류 기준 (위치/함수명/모듈/유형)
 * 2nd depth: 구체적 항목
 */

import {
  CodeMapping,
  CodeClassification,
  CodeDetail,
  CodeLocation,
} from '../core/types';

export interface CodeSymbol {
  name: string;
  type: 'function' | 'class' | 'variable' | 'import' | 'export' | 'interface' | 'type';
  location: CodeLocation;
  signature?: string;
  docstring?: string;
  children?: CodeSymbol[];  // 클래스의 메소드 등
}

export interface FileSymbols {
  filePath: string;
  symbols: CodeSymbol[];
  lastParsed: Date;
}

/**
 * 코드 매퍼 클래스
 */
export class CodeMapper {
  private fileSymbols: Map<string, FileSymbols> = new Map();
  private mappings: CodeMapping[] = [];

  /**
   * 파일의 심볼 분석 결과 등록
   */
  registerFileSymbols(filePath: string, symbols: CodeSymbol[]): void {
    this.fileSymbols.set(filePath, {
      filePath,
      symbols,
      lastParsed: new Date(),
    });
    this.rebuildMappings();
  }

  /**
   * 매핑 재구축
   */
  private rebuildMappings(): void {
    this.mappings = [];
    let id = 0;

    for (const [filePath, fileData] of this.fileSymbols) {
      for (const symbol of fileData.symbols) {
        this.mappings.push({
          id: `code-${id++}`,
          classification: this.classifySymbol(symbol),
          detail: {
            name: symbol.name,
            type: symbol.type,
            line: symbol.location.line,
            endLine: symbol.location.endLine,
            signature: symbol.signature,
            docstring: symbol.docstring,
          },
          location: symbol.location,
        });

        // 자식 심볼도 추가 (클래스 메소드 등)
        if (symbol.children) {
          for (const child of symbol.children) {
            this.mappings.push({
              id: `code-${id++}`,
              classification: CodeClassification.BY_FUNCTION,
              detail: {
                name: `${symbol.name}.${child.name}`,
                type: child.type,
                line: child.location.line,
                endLine: child.location.endLine,
                signature: child.signature,
              },
              location: child.location,
            });
          }
        }
      }
    }
  }

  private classifySymbol(symbol: CodeSymbol): CodeClassification {
    switch (symbol.type) {
      case 'function':
        return CodeClassification.BY_FUNCTION;
      case 'class':
      case 'interface':
        return CodeClassification.BY_MODULE;
      default:
        return CodeClassification.BY_TYPE;
    }
  }

  // =====================================================
  // 1st Depth: 분류별 접근
  // =====================================================

  /**
   * 분류 기준 목록 (1st depth)
   */
  getClassifications(): Array<{
    classification: CodeClassification;
    name: string;
    count: number;
  }> {
    const counts = new Map<CodeClassification, number>();

    for (const mapping of this.mappings) {
      counts.set(
        mapping.classification,
        (counts.get(mapping.classification) || 0) + 1
      );
    }

    return [
      {
        classification: CodeClassification.BY_LOCATION,
        name: '위치별',
        count: this.mappings.length,
      },
      {
        classification: CodeClassification.BY_FUNCTION,
        name: '함수별',
        count: counts.get(CodeClassification.BY_FUNCTION) || 0,
      },
      {
        classification: CodeClassification.BY_MODULE,
        name: '모듈별',
        count: counts.get(CodeClassification.BY_MODULE) || 0,
      },
      {
        classification: CodeClassification.BY_TYPE,
        name: '유형별',
        count: counts.get(CodeClassification.BY_TYPE) || 0,
      },
    ];
  }

  // =====================================================
  // 2nd Depth: 분류 내 항목 접근
  // =====================================================

  /**
   * 분류 내 항목 목록 (2nd depth)
   */
  getItemsByClassification(classification: CodeClassification): CodeMapping[] {
    if (classification === CodeClassification.BY_LOCATION) {
      // 위치별: 파일 > 라인 순 정렬
      return [...this.mappings].sort((a, b) => {
        const fileCompare = a.location.filePath.localeCompare(b.location.filePath);
        if (fileCompare !== 0) return fileCompare;
        return a.location.line - b.location.line;
      });
    }

    if (classification === CodeClassification.BY_RECENT) {
      // 최근 편집순 (외부에서 업데이트 필요)
      return [...this.mappings];
    }

    return this.mappings.filter((m) => m.classification === classification);
  }

  /**
   * 함수 목록
   */
  getFunctions(): CodeMapping[] {
    return this.getItemsByClassification(CodeClassification.BY_FUNCTION);
  }

  /**
   * 클래스/모듈 목록
   */
  getModules(): CodeMapping[] {
    return this.getItemsByClassification(CodeClassification.BY_MODULE);
  }

  /**
   * 파일별 심볼
   */
  getSymbolsByFile(filePath: string): CodeMapping[] {
    return this.mappings.filter((m) => m.location.filePath === filePath);
  }

  // =====================================================
  // 검색
  // =====================================================

  /**
   * 이름으로 검색
   */
  searchByName(query: string): CodeMapping[] {
    const normalized = query.toLowerCase();
    return this.mappings.filter((m) =>
      m.detail.name.toLowerCase().includes(normalized)
    );
  }

  /**
   * 라인 번호로 찾기
   */
  findByLine(filePath: string, line: number): CodeMapping | undefined {
    return this.mappings.find(
      (m) =>
        m.location.filePath === filePath &&
        m.location.line <= line &&
        (m.location.endLine ?? m.location.line) >= line
    );
  }

  // =====================================================
  // TTS용 설명 생성
  // =====================================================

  /**
   * 코드 항목 설명 (TTS용)
   */
  describeMapping(mapping: CodeMapping): string {
    const { detail, location } = mapping;
    const fileName = location.filePath.split('/').pop();

    let description = '';

    switch (detail.type) {
      case 'function':
        description = `함수 ${detail.name}`;
        if (detail.signature) {
          description += `, 시그니처: ${detail.signature}`;
        }
        break;
      case 'class':
        description = `클래스 ${detail.name}`;
        break;
      case 'interface':
        description = `인터페이스 ${detail.name}`;
        break;
      case 'variable':
        description = `변수 ${detail.name}`;
        break;
      case 'import':
        description = `임포트 ${detail.name}`;
        break;
      default:
        description = `${detail.type} ${detail.name}`;
    }

    description += `, ${fileName} ${detail.line}번째 줄`;

    if (detail.docstring) {
      description += `. ${detail.docstring}`;
    }

    return description;
  }

  /**
   * 분류별 요약 (TTS용)
   */
  describeSummary(): string {
    const classifications = this.getClassifications();
    const total = this.mappings.length;

    return `총 ${total}개의 코드 요소가 있습니다. ` +
      classifications
        .filter((c) => c.count > 0)
        .map((c) => `${c.name} ${c.count}개`)
        .join(', ');
  }
}

// 싱글톤 인스턴스
export const codeMapper = new CodeMapper();
