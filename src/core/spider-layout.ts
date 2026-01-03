/**
 * 거미줄(Spider Web) 레이아웃 시스템
 *
 * 중앙에서 8개 방향으로 레이아웃 배치
 * 음성 명령으로 방향 지정하여 즉시 접근
 */

import {
  SpiderDirection,
  LayoutTag,
  FeatureAttribute,
  FeatureCategory,
} from './types';

// =====================================================
// 기본 레이아웃 정의
// =====================================================
export const SPIDER_LAYOUTS: Record<SpiderDirection, LayoutTag> = {
  [SpiderDirection.CENTER]: {
    id: 'layout-center',
    direction: SpiderDirection.CENTER,
    name: '에디터',
    aliases: ['코드', '편집기', '센터', '중앙', '메인'],
    description: '코드 편집 영역입니다. 현재 파일의 내용을 음성으로 탐색할 수 있습니다.',
    shortcut: 'Escape',
  },
  [SpiderDirection.NORTH]: {
    id: 'layout-north',
    direction: SpiderDirection.NORTH,
    name: '파일',
    aliases: ['파일 탐색기', '폴더', '탐색기', '프로젝트', '트리'],
    description: '파일 탐색기입니다. 프로젝트의 파일과 폴더를 탐색합니다.',
    shortcut: 'Ctrl+Shift+E',
  },
  [SpiderDirection.NORTH_EAST]: {
    id: 'layout-north-east',
    direction: SpiderDirection.NORTH_EAST,
    name: '검색',
    aliases: ['찾기', '서치', '전역 검색'],
    description: '검색 패널입니다. 프로젝트 전체에서 텍스트를 검색합니다.',
    shortcut: 'Ctrl+Shift+F',
  },
  [SpiderDirection.EAST]: {
    id: 'layout-east',
    direction: SpiderDirection.EAST,
    name: '디버거',
    aliases: ['디버그', '브레이크포인트', '실행', '런'],
    description: '디버거 패널입니다. 코드 실행과 디버깅을 제어합니다.',
    shortcut: 'Ctrl+Shift+D',
  },
  [SpiderDirection.SOUTH_EAST]: {
    id: 'layout-south-east',
    direction: SpiderDirection.SOUTH_EAST,
    name: '에러',
    aliases: ['문제', '오류', '경고', '진단'],
    description: '에러 패널입니다. 코드의 오류와 경고를 확인합니다.',
    shortcut: 'Ctrl+Shift+M',
  },
  [SpiderDirection.SOUTH]: {
    id: 'layout-south',
    direction: SpiderDirection.SOUTH,
    name: '히스토리',
    aliases: ['기록', '최근', '되돌리기', '언두'],
    description: '히스토리 패널입니다. 편집 기록과 되돌리기를 관리합니다.',
    shortcut: 'Ctrl+Shift+H',
  },
  [SpiderDirection.SOUTH_WEST]: {
    id: 'layout-south-west',
    direction: SpiderDirection.SOUTH_WEST,
    name: '깃',
    aliases: ['Git', '버전', '소스 컨트롤', '커밋'],
    description: 'Git 패널입니다. 버전 관리와 커밋을 수행합니다.',
    shortcut: 'Ctrl+Shift+G',
  },
  [SpiderDirection.WEST]: {
    id: 'layout-west',
    direction: SpiderDirection.WEST,
    name: '터미널',
    aliases: ['콘솔', '쉘', '명령어', '커맨드'],
    description: '터미널 패널입니다. 명령어를 실행합니다.',
    shortcut: 'Ctrl+`',
  },
  [SpiderDirection.NORTH_WEST]: {
    id: 'layout-north-west',
    direction: SpiderDirection.NORTH_WEST,
    name: '설정',
    aliases: ['옵션', '환경설정', '세팅', '프리퍼런스'],
    description: '설정 패널입니다. IDE 환경을 설정합니다.',
    shortcut: 'Ctrl+,',
  },
};

// =====================================================
// 레이아웃별 기능 정의 (2nd Depth)
// =====================================================
export const LAYOUT_FEATURES: Record<SpiderDirection, FeatureAttribute[]> = {
  [SpiderDirection.CENTER]: [
    {
      id: 'editor-current-line',
      parentLayoutId: 'layout-center',
      name: '현재 줄',
      aliases: ['이 줄', '지금 줄', '현재 라인'],
      action: async () => {},
      description: '현재 커서가 위치한 줄을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'editor-current-function',
      parentLayoutId: 'layout-center',
      name: '현재 함수',
      aliases: ['이 함수', '지금 함수', '현재 메소드'],
      action: async () => {},
      description: '현재 커서가 위치한 함수 전체를 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'editor-next-function',
      parentLayoutId: 'layout-center',
      name: '다음 함수',
      aliases: ['다음 메소드', '아래 함수'],
      action: async () => {},
      description: '다음 함수로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'editor-prev-function',
      parentLayoutId: 'layout-center',
      name: '이전 함수',
      aliases: ['위 함수', '이전 메소드'],
      action: async () => {},
      description: '이전 함수로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'editor-go-to-line',
      parentLayoutId: 'layout-center',
      name: '줄 이동',
      aliases: ['라인 이동', '줄로 가기'],
      action: async () => {},
      description: '특정 줄 번호로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'editor-read-block',
      parentLayoutId: 'layout-center',
      name: '블록 읽기',
      aliases: ['코드 블록', '현재 블록'],
      action: async () => {},
      description: '현재 코드 블록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'editor-signature',
      parentLayoutId: 'layout-center',
      name: '시그니처',
      aliases: ['함수 정의', '파라미터'],
      action: async () => {},
      description: '현재 함수의 시그니처를 읽습니다.',
      category: FeatureCategory.INFO,
    },
  ],

  [SpiderDirection.NORTH]: [
    {
      id: 'file-open',
      parentLayoutId: 'layout-north',
      name: '파일 열기',
      aliases: ['열기', '오픈'],
      action: async () => {},
      description: '파일을 엽니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'file-list',
      parentLayoutId: 'layout-north',
      name: '파일 목록',
      aliases: ['목록', '리스트'],
      action: async () => {},
      description: '현재 폴더의 파일 목록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'file-parent',
      parentLayoutId: 'layout-north',
      name: '상위 폴더',
      aliases: ['부모 폴더', '위로'],
      action: async () => {},
      description: '상위 폴더로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'file-recent',
      parentLayoutId: 'layout-north',
      name: '최근 파일',
      aliases: ['최근', '리센트'],
      action: async () => {},
      description: '최근 열었던 파일 목록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'file-new',
      parentLayoutId: 'layout-north',
      name: '새 파일',
      aliases: ['생성', '만들기'],
      action: async () => {},
      description: '새 파일을 생성합니다.',
      category: FeatureCategory.ACTION,
    },
  ],

  [SpiderDirection.NORTH_EAST]: [
    {
      id: 'search-text',
      parentLayoutId: 'layout-north-east',
      name: '텍스트 검색',
      aliases: ['검색', '찾기'],
      action: async () => {},
      description: '텍스트를 검색합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'search-symbol',
      parentLayoutId: 'layout-north-east',
      name: '심볼 검색',
      aliases: ['함수 검색', '변수 검색'],
      action: async () => {},
      description: '함수나 변수 등 심볼을 검색합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'search-file',
      parentLayoutId: 'layout-north-east',
      name: '파일 검색',
      aliases: ['파일 찾기'],
      action: async () => {},
      description: '파일 이름으로 검색합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'search-results',
      parentLayoutId: 'layout-north-east',
      name: '검색 결과',
      aliases: ['결과', '결과 목록'],
      action: async () => {},
      description: '검색 결과를 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'search-next',
      parentLayoutId: 'layout-north-east',
      name: '다음 결과',
      aliases: ['다음', '넥스트'],
      action: async () => {},
      description: '다음 검색 결과로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
  ],

  [SpiderDirection.EAST]: [
    {
      id: 'debug-start',
      parentLayoutId: 'layout-east',
      name: '실행',
      aliases: ['시작', '런', '스타트'],
      action: async () => {},
      description: '디버깅을 시작합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-stop',
      parentLayoutId: 'layout-east',
      name: '중지',
      aliases: ['스탑', '멈춤'],
      action: async () => {},
      description: '디버깅을 중지합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-step-over',
      parentLayoutId: 'layout-east',
      name: '다음 줄',
      aliases: ['스텝 오버', '넘어가기'],
      action: async () => {},
      description: '다음 줄로 넘어갑니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-step-into',
      parentLayoutId: 'layout-east',
      name: '들어가기',
      aliases: ['스텝 인투', '진입'],
      action: async () => {},
      description: '함수 안으로 들어갑니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-step-out',
      parentLayoutId: 'layout-east',
      name: '나가기',
      aliases: ['스텝 아웃', '탈출'],
      action: async () => {},
      description: '현재 함수에서 나갑니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-breakpoint',
      parentLayoutId: 'layout-east',
      name: '중단점',
      aliases: ['브레이크포인트', '토글'],
      action: async () => {},
      description: '현재 줄에 중단점을 설정/해제합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'debug-variables',
      parentLayoutId: 'layout-east',
      name: '변수 보기',
      aliases: ['변수', '값'],
      action: async () => {},
      description: '현재 스코프의 변수들을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'debug-callstack',
      parentLayoutId: 'layout-east',
      name: '콜스택',
      aliases: ['호출 스택', '스택'],
      action: async () => {},
      description: '현재 호출 스택을 읽습니다.',
      category: FeatureCategory.INFO,
    },
  ],

  [SpiderDirection.SOUTH_EAST]: [
    {
      id: 'error-list',
      parentLayoutId: 'layout-south-east',
      name: '에러 목록',
      aliases: ['목록', '전체'],
      action: async () => {},
      description: '모든 에러와 경고를 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'error-current',
      parentLayoutId: 'layout-south-east',
      name: '현재 에러',
      aliases: ['이 에러', '지금'],
      action: async () => {},
      description: '현재 위치의 에러를 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'error-next',
      parentLayoutId: 'layout-south-east',
      name: '다음 에러',
      aliases: ['다음', '넥스트'],
      action: async () => {},
      description: '다음 에러로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'error-prev',
      parentLayoutId: 'layout-south-east',
      name: '이전 에러',
      aliases: ['이전', '프리비어스'],
      action: async () => {},
      description: '이전 에러로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'error-fix',
      parentLayoutId: 'layout-south-east',
      name: '빠른 수정',
      aliases: ['퀵 픽스', '수정'],
      action: async () => {},
      description: '현재 에러의 빠른 수정을 적용합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'error-by-severity',
      parentLayoutId: 'layout-south-east',
      name: '심각도별',
      aliases: ['에러만', '경고만'],
      action: async () => {},
      description: '심각도별로 에러를 필터링합니다.',
      category: FeatureCategory.INFO,
    },
  ],

  [SpiderDirection.SOUTH]: [
    {
      id: 'history-undo',
      parentLayoutId: 'layout-south',
      name: '되돌리기',
      aliases: ['언두', '취소'],
      action: async () => {},
      description: '마지막 작업을 되돌립니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'history-redo',
      parentLayoutId: 'layout-south',
      name: '다시 실행',
      aliases: ['리두', '재실행'],
      action: async () => {},
      description: '되돌린 작업을 다시 실행합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'history-list',
      parentLayoutId: 'layout-south',
      name: '기록 목록',
      aliases: ['목록', '전체'],
      action: async () => {},
      description: '편집 기록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'history-jump',
      parentLayoutId: 'layout-south',
      name: '기록 이동',
      aliases: ['점프', '이동'],
      action: async () => {},
      description: '특정 기록 시점으로 이동합니다.',
      category: FeatureCategory.NAVIGATION,
    },
    {
      id: 'history-recent-files',
      parentLayoutId: 'layout-south',
      name: '최근 편집',
      aliases: ['최근', '리센트'],
      action: async () => {},
      description: '최근 편집한 위치 목록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
  ],

  [SpiderDirection.SOUTH_WEST]: [
    {
      id: 'git-status',
      parentLayoutId: 'layout-south-west',
      name: '상태',
      aliases: ['스테이터스', '변경사항'],
      action: async () => {},
      description: 'Git 상태를 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'git-stage',
      parentLayoutId: 'layout-south-west',
      name: '스테이지',
      aliases: ['추가', '애드'],
      action: async () => {},
      description: '현재 파일을 스테이징합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'git-commit',
      parentLayoutId: 'layout-south-west',
      name: '커밋',
      aliases: ['저장', '확정'],
      action: async () => {},
      description: '스테이징된 변경사항을 커밋합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'git-push',
      parentLayoutId: 'layout-south-west',
      name: '푸시',
      aliases: ['업로드', '올리기'],
      action: async () => {},
      description: '커밋을 원격에 푸시합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'git-pull',
      parentLayoutId: 'layout-south-west',
      name: '풀',
      aliases: ['다운로드', '가져오기'],
      action: async () => {},
      description: '원격의 변경사항을 가져옵니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'git-diff',
      parentLayoutId: 'layout-south-west',
      name: '변경 내용',
      aliases: ['디프', '차이'],
      action: async () => {},
      description: '현재 파일의 변경 내용을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'git-log',
      parentLayoutId: 'layout-south-west',
      name: '커밋 기록',
      aliases: ['로그', '히스토리'],
      action: async () => {},
      description: '커밋 기록을 읽습니다.',
      category: FeatureCategory.INFO,
    },
  ],

  [SpiderDirection.WEST]: [
    {
      id: 'terminal-new',
      parentLayoutId: 'layout-west',
      name: '새 터미널',
      aliases: ['생성', '열기'],
      action: async () => {},
      description: '새 터미널을 엽니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'terminal-run',
      parentLayoutId: 'layout-west',
      name: '명령 실행',
      aliases: ['실행', '런'],
      action: async () => {},
      description: '명령어를 실행합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'terminal-output',
      parentLayoutId: 'layout-west',
      name: '출력 읽기',
      aliases: ['결과', '아웃풋'],
      action: async () => {},
      description: '터미널 출력을 읽습니다.',
      category: FeatureCategory.INFO,
    },
    {
      id: 'terminal-clear',
      parentLayoutId: 'layout-west',
      name: '지우기',
      aliases: ['클리어', '초기화'],
      action: async () => {},
      description: '터미널을 지웁니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'terminal-kill',
      parentLayoutId: 'layout-west',
      name: '프로세스 종료',
      aliases: ['킬', '중지'],
      action: async () => {},
      description: '실행 중인 프로세스를 종료합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'terminal-switch',
      parentLayoutId: 'layout-west',
      name: '터미널 전환',
      aliases: ['전환', '스위치'],
      action: async () => {},
      description: '다른 터미널로 전환합니다.',
      category: FeatureCategory.NAVIGATION,
    },
  ],

  [SpiderDirection.NORTH_WEST]: [
    {
      id: 'settings-voice',
      parentLayoutId: 'layout-north-west',
      name: '음성 설정',
      aliases: ['보이스', 'TTS'],
      action: async () => {},
      description: '음성 인식 및 TTS 설정을 변경합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'settings-speed',
      parentLayoutId: 'layout-north-west',
      name: '읽기 속도',
      aliases: ['스피드', '빠르기'],
      action: async () => {},
      description: 'TTS 읽기 속도를 조절합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'settings-shortcuts',
      parentLayoutId: 'layout-north-west',
      name: '단축키',
      aliases: ['키보드', '핫키'],
      action: async () => {},
      description: '단축키 설정을 변경합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'settings-theme',
      parentLayoutId: 'layout-north-west',
      name: '테마',
      aliases: ['고대비', '색상'],
      action: async () => {},
      description: '고대비 테마를 설정합니다.',
      category: FeatureCategory.ACTION,
    },
    {
      id: 'settings-help',
      parentLayoutId: 'layout-north-west',
      name: '도움말',
      aliases: ['헬프', '가이드'],
      action: async () => {},
      description: '사용 가이드를 읽습니다.',
      category: FeatureCategory.INFO,
    },
  ],
};

// =====================================================
// 레이아웃 매니저 클래스
// =====================================================
export class SpiderLayoutManager {
  private currentDirection: SpiderDirection = SpiderDirection.CENTER;
  private layouts = SPIDER_LAYOUTS;
  private features = LAYOUT_FEATURES;

  getCurrentLayout(): LayoutTag {
    return this.layouts[this.currentDirection];
  }

  getCurrentDirection(): SpiderDirection {
    return this.currentDirection;
  }

  /**
   * 방향으로 레이아웃 이동 (1st depth)
   */
  navigateTo(direction: SpiderDirection): LayoutTag {
    this.currentDirection = direction;
    return this.layouts[direction];
  }

  /**
   * 이름/별칭으로 레이아웃 찾기
   */
  findLayoutByName(name: string): LayoutTag | undefined {
    const normalizedName = name.toLowerCase().trim();

    for (const layout of Object.values(this.layouts)) {
      if (layout.name.toLowerCase() === normalizedName) {
        return layout;
      }
      if (layout.aliases.some((alias) => alias.toLowerCase() === normalizedName)) {
        return layout;
      }
    }
    return undefined;
  }

  /**
   * 현재 레이아웃의 기능 목록 (2nd depth)
   */
  getCurrentFeatures(): FeatureAttribute[] {
    return this.features[this.currentDirection];
  }

  /**
   * 기능 이름으로 찾기
   */
  findFeatureByName(name: string): FeatureAttribute | undefined {
    const normalizedName = name.toLowerCase().trim();
    const features = this.getCurrentFeatures();

    for (const feature of features) {
      if (feature.name.toLowerCase() === normalizedName) {
        return feature;
      }
      if (feature.aliases.some((alias) => alias.toLowerCase() === normalizedName)) {
        return feature;
      }
    }
    return undefined;
  }

  /**
   * 모든 레이아웃 목록 가져오기 (TTS용)
   */
  getAllLayoutDescriptions(): string[] {
    return Object.values(this.layouts).map(
      (layout) => `${layout.name}: ${layout.description}`
    );
  }

  /**
   * 현재 레이아웃의 모든 기능 설명 (TTS용)
   */
  getCurrentFeatureDescriptions(): string[] {
    return this.getCurrentFeatures().map(
      (feature) => `${feature.name}: ${feature.description}`
    );
  }

  /**
   * 시계 방향으로 다음 레이아웃
   */
  nextClockwise(): LayoutTag {
    const order: SpiderDirection[] = [
      SpiderDirection.NORTH,
      SpiderDirection.NORTH_EAST,
      SpiderDirection.EAST,
      SpiderDirection.SOUTH_EAST,
      SpiderDirection.SOUTH,
      SpiderDirection.SOUTH_WEST,
      SpiderDirection.WEST,
      SpiderDirection.NORTH_WEST,
    ];

    if (this.currentDirection === SpiderDirection.CENTER) {
      this.currentDirection = SpiderDirection.NORTH;
    } else {
      const currentIndex = order.indexOf(this.currentDirection);
      const nextIndex = (currentIndex + 1) % order.length;
      this.currentDirection = order[nextIndex];
    }

    return this.layouts[this.currentDirection];
  }

  /**
   * 반시계 방향으로 다음 레이아웃
   */
  nextCounterClockwise(): LayoutTag {
    const order: SpiderDirection[] = [
      SpiderDirection.NORTH,
      SpiderDirection.NORTH_EAST,
      SpiderDirection.EAST,
      SpiderDirection.SOUTH_EAST,
      SpiderDirection.SOUTH,
      SpiderDirection.SOUTH_WEST,
      SpiderDirection.WEST,
      SpiderDirection.NORTH_WEST,
    ];

    if (this.currentDirection === SpiderDirection.CENTER) {
      this.currentDirection = SpiderDirection.NORTH;
    } else {
      const currentIndex = order.indexOf(this.currentDirection);
      const prevIndex = (currentIndex - 1 + order.length) % order.length;
      this.currentDirection = order[prevIndex];
    }

    return this.layouts[this.currentDirection];
  }

  /**
   * 중앙(에디터)으로 복귀
   */
  goToCenter(): LayoutTag {
    this.currentDirection = SpiderDirection.CENTER;
    return this.layouts[SpiderDirection.CENTER];
  }
}

// 싱글톤 인스턴스
export const spiderLayout = new SpiderLayoutManager();
