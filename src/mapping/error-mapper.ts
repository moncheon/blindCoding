/**
 * 에러 매핑 시스템
 *
 * 에러/경고/힌트를 거미줄 구조로 매핑
 * 1st depth: 분류 기준 (심각도/파일/유형/소스)
 * 2nd depth: 개별 에러
 */

import {
  ErrorMapping,
  ErrorClassification,
  CodeLocation,
  QuickFix,
} from '../core/types';

export interface DiagnosticInfo {
  severity: 'error' | 'warning' | 'info' | 'hint';
  message: string;
  code?: string;
  source: string;
  location: CodeLocation;
  quickFixes?: QuickFix[];
}

/**
 * 에러 매퍼 클래스
 */
export class ErrorMapper {
  private errors: ErrorMapping[] = [];
  private currentIndex = 0;

  /**
   * 에러 목록 설정
   */
  setErrors(diagnostics: DiagnosticInfo[]): void {
    this.errors = diagnostics.map((diag, index) => ({
      id: `error-${index}`,
      classification: this.classifyError(diag),
      severity: diag.severity,
      message: diag.message,
      code: diag.code,
      location: diag.location,
      source: diag.source,
      quickFix: diag.quickFixes,
    }));
    this.currentIndex = 0;
  }

  /**
   * 에러 추가
   */
  addError(diagnostic: DiagnosticInfo): void {
    this.errors.push({
      id: `error-${this.errors.length}`,
      classification: this.classifyError(diagnostic),
      severity: diagnostic.severity,
      message: diagnostic.message,
      code: diagnostic.code,
      location: diagnostic.location,
      source: diagnostic.source,
      quickFix: diagnostic.quickFixes,
    });
  }

  /**
   * 에러 제거
   */
  removeError(id: string): void {
    this.errors = this.errors.filter((e) => e.id !== id);
  }

  /**
   * 전체 초기화
   */
  clear(): void {
    this.errors = [];
    this.currentIndex = 0;
  }

  private classifyError(diag: DiagnosticInfo): ErrorClassification {
    // 기본적으로 심각도별 분류
    return ErrorClassification.BY_SEVERITY;
  }

  // =====================================================
  // 1st Depth: 분류별 접근
  // =====================================================

  /**
   * 분류 기준 목록 (1st depth)
   */
  getClassifications(): Array<{
    classification: ErrorClassification;
    name: string;
    count: number;
  }> {
    const bySeverity = {
      error: this.errors.filter((e) => e.severity === 'error').length,
      warning: this.errors.filter((e) => e.severity === 'warning').length,
      info: this.errors.filter((e) => e.severity === 'info').length,
      hint: this.errors.filter((e) => e.severity === 'hint').length,
    };

    const byFile = new Set(this.errors.map((e) => e.location.filePath)).size;
    const bySource = new Set(this.errors.map((e) => e.source)).size;

    return [
      {
        classification: ErrorClassification.BY_SEVERITY,
        name: '심각도별',
        count: this.errors.length,
      },
      {
        classification: ErrorClassification.BY_FILE,
        name: '파일별',
        count: byFile,
      },
      {
        classification: ErrorClassification.BY_SOURCE,
        name: '소스별',
        count: bySource,
      },
    ];
  }

  // =====================================================
  // 2nd Depth: 분류 내 항목
  // =====================================================

  /**
   * 심각도별 에러
   */
  getBySeverity(severity: 'error' | 'warning' | 'info' | 'hint'): ErrorMapping[] {
    return this.errors.filter((e) => e.severity === severity);
  }

  /**
   * 파일별 에러
   */
  getByFile(filePath: string): ErrorMapping[] {
    return this.errors.filter((e) => e.location.filePath === filePath);
  }

  /**
   * 소스별 에러 (ESLint, TypeScript 등)
   */
  getBySource(source: string): ErrorMapping[] {
    return this.errors.filter((e) => e.source === source);
  }

  /**
   * 전체 에러
   */
  getAllErrors(): ErrorMapping[] {
    return this.errors.filter((e) => e.severity === 'error');
  }

  /**
   * 전체 경고
   */
  getAllWarnings(): ErrorMapping[] {
    return this.errors.filter((e) => e.severity === 'warning');
  }

  // =====================================================
  // 네비게이션
  // =====================================================

  /**
   * 현재 에러
   */
  getCurrent(): ErrorMapping | undefined {
    return this.errors[this.currentIndex];
  }

  /**
   * 다음 에러
   */
  next(): ErrorMapping | undefined {
    if (this.errors.length === 0) return undefined;
    this.currentIndex = (this.currentIndex + 1) % this.errors.length;
    return this.errors[this.currentIndex];
  }

  /**
   * 이전 에러
   */
  previous(): ErrorMapping | undefined {
    if (this.errors.length === 0) return undefined;
    this.currentIndex =
      (this.currentIndex - 1 + this.errors.length) % this.errors.length;
    return this.errors[this.currentIndex];
  }

  /**
   * 첫 번째 에러
   */
  first(): ErrorMapping | undefined {
    if (this.errors.length === 0) return undefined;
    this.currentIndex = 0;
    return this.errors[0];
  }

  /**
   * 다음 에러로 (에러만, 경고 제외)
   */
  nextError(): ErrorMapping | undefined {
    const onlyErrors = this.errors.filter((e) => e.severity === 'error');
    if (onlyErrors.length === 0) return undefined;

    const currentInErrors = onlyErrors.findIndex(
      (e) => e.id === this.errors[this.currentIndex]?.id
    );
    const nextIndex =
      currentInErrors === -1 ? 0 : (currentInErrors + 1) % onlyErrors.length;

    const next = onlyErrors[nextIndex];
    this.currentIndex = this.errors.findIndex((e) => e.id === next.id);
    return next;
  }

  // =====================================================
  // 빠른 수정
  // =====================================================

  /**
   * 현재 에러의 빠른 수정 옵션
   */
  getQuickFixes(): QuickFix[] {
    return this.getCurrent()?.quickFix || [];
  }

  /**
   * 첫 번째 빠른 수정 적용
   */
  async applyFirstFix(): Promise<boolean> {
    const fixes = this.getQuickFixes();
    if (fixes.length > 0) {
      await fixes[0].action();
      return true;
    }
    return false;
  }

  // =====================================================
  // TTS용 설명
  // =====================================================

  /**
   * 에러 설명 (TTS용)
   */
  describeError(error: ErrorMapping): string {
    const fileName = error.location.filePath.split('/').pop();
    const severityKo = {
      error: '에러',
      warning: '경고',
      info: '정보',
      hint: '힌트',
    }[error.severity];

    let description = `${severityKo}: ${error.message}. `;
    description += `${fileName} ${error.location.line}번째 줄`;

    if (error.code) {
      description += `, 코드: ${error.code}`;
    }

    if (error.quickFix && error.quickFix.length > 0) {
      description += `. 빠른 수정 ${error.quickFix.length}개 있음`;
    }

    return description;
  }

  /**
   * 요약 (TTS용)
   */
  describeSummary(): string {
    const errors = this.getAllErrors().length;
    const warnings = this.getAllWarnings().length;

    if (errors === 0 && warnings === 0) {
      return '에러와 경고가 없습니다.';
    }

    let summary = '';
    if (errors > 0) {
      summary += `에러 ${errors}개`;
    }
    if (warnings > 0) {
      if (summary) summary += ', ';
      summary += `경고 ${warnings}개`;
    }
    summary += '가 있습니다.';

    return summary;
  }

  /**
   * 현재 위치 설명
   */
  describePosition(): string {
    if (this.errors.length === 0) {
      return '에러가 없습니다.';
    }
    return `${this.errors.length}개 중 ${this.currentIndex + 1}번째`;
  }
}

// 싱글톤 인스턴스
export const errorMapper = new ErrorMapper();
