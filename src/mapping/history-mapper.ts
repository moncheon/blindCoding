/**
 * 히스토리 매핑 시스템
 *
 * 편집/네비게이션/액션 기록을 거미줄 구조로 매핑
 * 1st depth: 분류 기준 (유형/시간/파일)
 * 2nd depth: 개별 기록
 */

import { HistoryEntry, HistoryType, CodeLocation } from '../core/types';

/**
 * 히스토리 매퍼 클래스
 */
export class HistoryMapper {
  private entries: HistoryEntry[] = [];
  private currentIndex = -1;
  private maxEntries = 100;

  /**
   * 기록 추가
   */
  addEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): HistoryEntry {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };

    // 현재 위치 이후의 기록 삭제 (redo 불가능하게)
    if (this.currentIndex < this.entries.length - 1) {
      this.entries = this.entries.slice(0, this.currentIndex + 1);
    }

    this.entries.push(newEntry);
    this.currentIndex = this.entries.length - 1;

    // 최대 개수 초과 시 오래된 것 삭제
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
      this.currentIndex--;
    }

    return newEntry;
  }

  // =====================================================
  // 1st Depth: 분류별 접근
  // =====================================================

  /**
   * 분류 기준 목록 (1st depth)
   */
  getClassifications(): Array<{
    type: HistoryType | 'time' | 'file';
    name: string;
    count: number;
  }> {
    const byType = new Map<HistoryType, number>();
    const byFile = new Set<string>();

    for (const entry of this.entries) {
      byType.set(entry.type, (byType.get(entry.type) || 0) + 1);
      if (entry.location) {
        byFile.add(entry.location.filePath);
      }
    }

    return [
      { type: HistoryType.EDIT, name: '편집', count: byType.get(HistoryType.EDIT) || 0 },
      { type: HistoryType.NAVIGATION, name: '이동', count: byType.get(HistoryType.NAVIGATION) || 0 },
      { type: HistoryType.DEBUG, name: '디버그', count: byType.get(HistoryType.DEBUG) || 0 },
      { type: HistoryType.FILE, name: '파일', count: byType.get(HistoryType.FILE) || 0 },
      { type: HistoryType.GIT, name: 'Git', count: byType.get(HistoryType.GIT) || 0 },
      { type: 'time', name: '시간순', count: this.entries.length },
      { type: 'file', name: '파일별', count: byFile.size },
    ];
  }

  // =====================================================
  // 2nd Depth: 분류 내 항목
  // =====================================================

  /**
   * 유형별 기록
   */
  getByType(type: HistoryType): HistoryEntry[] {
    return this.entries.filter((e) => e.type === type);
  }

  /**
   * 파일별 기록
   */
  getByFile(filePath: string): HistoryEntry[] {
    return this.entries.filter((e) => e.location?.filePath === filePath);
  }

  /**
   * 최근 N개
   */
  getRecent(count: number = 10): HistoryEntry[] {
    return this.entries.slice(-count).reverse();
  }

  /**
   * 시간 범위별
   */
  getByTimeRange(startTime: Date, endTime: Date): HistoryEntry[] {
    return this.entries.filter(
      (e) => e.timestamp >= startTime && e.timestamp <= endTime
    );
  }

  /**
   * 최근 N분간
   */
  getLastMinutes(minutes: number): HistoryEntry[] {
    const cutoff = new Date(Date.now() - minutes * 60 * 1000);
    return this.entries.filter((e) => e.timestamp >= cutoff);
  }

  // =====================================================
  // Undo/Redo
  // =====================================================

  /**
   * Undo 가능 여부
   */
  canUndo(): boolean {
    return this.currentIndex >= 0 && this.entries[this.currentIndex]?.undo !== undefined;
  }

  /**
   * Redo 가능 여부
   */
  canRedo(): boolean {
    return (
      this.currentIndex < this.entries.length - 1 &&
      this.entries[this.currentIndex + 1]?.redo !== undefined
    );
  }

  /**
   * Undo 실행
   */
  async undo(): Promise<HistoryEntry | null> {
    if (!this.canUndo()) return null;

    const entry = this.entries[this.currentIndex];
    if (entry.undo) {
      await entry.undo();
    }
    this.currentIndex--;
    return entry;
  }

  /**
   * Redo 실행
   */
  async redo(): Promise<HistoryEntry | null> {
    if (!this.canRedo()) return null;

    this.currentIndex++;
    const entry = this.entries[this.currentIndex];
    if (entry.redo) {
      await entry.redo();
    }
    return entry;
  }

  /**
   * 특정 시점으로 이동
   */
  async jumpTo(entryId: string): Promise<boolean> {
    const targetIndex = this.entries.findIndex((e) => e.id === entryId);
    if (targetIndex === -1) return false;

    // 현재보다 과거면 undo
    while (this.currentIndex > targetIndex) {
      await this.undo();
    }

    // 현재보다 미래면 redo
    while (this.currentIndex < targetIndex) {
      await this.redo();
    }

    return true;
  }

  // =====================================================
  // 네비게이션 (이전 위치)
  // =====================================================

  /**
   * 이전 편집 위치
   */
  getPreviousEditLocation(): CodeLocation | undefined {
    const edits = this.getByType(HistoryType.EDIT);
    if (edits.length < 2) return undefined;
    return edits[edits.length - 2].location;
  }

  /**
   * 이전 위치들 (Go Back 기능)
   */
  getPreviousLocations(count: number = 5): CodeLocation[] {
    const locations: CodeLocation[] = [];
    const seen = new Set<string>();

    for (let i = this.entries.length - 1; i >= 0 && locations.length < count; i--) {
      const loc = this.entries[i].location;
      if (loc) {
        const key = `${loc.filePath}:${loc.line}`;
        if (!seen.has(key)) {
          seen.add(key);
          locations.push(loc);
        }
      }
    }

    return locations;
  }

  // =====================================================
  // TTS용 설명
  // =====================================================

  /**
   * 기록 설명 (TTS용)
   */
  describeEntry(entry: HistoryEntry): string {
    const typeKo = {
      [HistoryType.EDIT]: '편집',
      [HistoryType.NAVIGATION]: '이동',
      [HistoryType.DEBUG]: '디버그',
      [HistoryType.FILE]: '파일',
      [HistoryType.GIT]: 'Git',
    }[entry.type];

    const timeAgo = this.getTimeAgo(entry.timestamp);

    let description = `${timeAgo}에 ${typeKo}: ${entry.description}`;

    if (entry.location) {
      const fileName = entry.location.filePath.split('/').pop();
      description += `, ${fileName} ${entry.location.line}번째 줄`;
    }

    return description;
  }

  private getTimeAgo(date: Date): string {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) return '방금';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}분 전`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}시간 전`;
    return `${Math.floor(seconds / 86400)}일 전`;
  }

  /**
   * 요약 (TTS용)
   */
  describeSummary(): string {
    if (this.entries.length === 0) {
      return '기록이 없습니다.';
    }

    const recent = this.getRecent(3);
    let summary = `총 ${this.entries.length}개의 기록이 있습니다. `;
    summary += `최근: ${recent.map((e) => e.description).join(', ')}`;

    if (this.canUndo()) {
      summary += '. 되돌리기 가능';
    }

    return summary;
  }

  /**
   * 현재 상태 설명
   */
  describeCurrentState(): string {
    if (this.entries.length === 0) {
      return '기록이 없습니다.';
    }

    let state = `${this.entries.length}개 중 ${this.currentIndex + 1}번째 위치`;

    if (this.canUndo()) {
      state += ', 되돌리기 가능';
    }
    if (this.canRedo()) {
      state += ', 다시 실행 가능';
    }

    return state;
  }
}

// 싱글톤 인스턴스
export const historyMapper = new HistoryMapper();
