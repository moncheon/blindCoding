/**
 * BlindCoding IDE 메인 React 앱
 *
 * 거미줄 레이아웃 UI와 음성 컨트롤러 통합
 */

import React, { useEffect, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { SpiderDirection } from '../core/types';
import { SPIDER_LAYOUTS, LAYOUT_FEATURES, spiderLayout } from '../core/spider-layout';
import { voiceController } from '../core/voice-controller';
import { tts, say } from '../voice/text-to-speech';

// 타입 정의
interface LayoutPanelProps {
  direction: SpiderDirection;
  isActive: boolean;
  onActivate: () => void;
}

interface AppState {
  currentDirection: SpiderDirection;
  isListening: boolean;
  isAwake: boolean;
  lastFeedback: string;
  showHelp: boolean;
}

// 레이아웃 패널 컴포넌트
function LayoutPanel({ direction, isActive, onActivate }: LayoutPanelProps) {
  const layout = SPIDER_LAYOUTS[direction];
  const features = LAYOUT_FEATURES[direction];

  const directionClass = `panel-${direction}`;

  return (
    <section
      className={`layout-panel ${directionClass} ${isActive ? 'active' : ''}`}
      role="region"
      aria-label={`${layout.name} 패널`}
      tabIndex={0}
      onClick={onActivate}
      onFocus={onActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onActivate();
        }
      }}
    >
      <h2>
        {layout.name}
        <span className="direction">({direction})</span>
      </h2>
      <ul className="feature-list" role="list">
        {features.slice(0, 5).map((feature) => (
          <li
            key={feature.id}
            className="feature-item"
            role="listitem"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              say(feature.description);
            }}
          >
            <div className="name">{feature.name}</div>
            <div className="description">{feature.description}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// 음성 상태 표시
function VoiceStatus({ isListening, isAwake }: { isListening: boolean; isAwake: boolean }) {
  let statusText = '대기 중';
  let indicatorClass = '';

  if (isListening && isAwake) {
    statusText = '명령 대기 중';
    indicatorClass = 'awake';
  } else if (isListening) {
    statusText = '듣는 중...';
    indicatorClass = 'listening';
  }

  return (
    <div className="voice-status" role="status" aria-live="polite">
      <div className={`voice-indicator ${indicatorClass}`} aria-hidden="true" />
      <span>{statusText}</span>
    </div>
  );
}

// 도움말 오버레이
function HelpOverlay({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="help-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
      onClick={onClose}
    >
      <div className="help-content" onClick={(e) => e.stopPropagation()}>
        <h2 id="help-title">BlindCoding IDE 도움말</h2>

        <section className="help-section">
          <h3>거미줄 레이아웃</h3>
          <p>
            IDE는 중앙(에디터)을 기준으로 8개 방향에 기능이 배치되어 있습니다.
            음성 명령 한 번으로 레이아웃 이동, 두 번으로 기능 실행이 가능합니다.
          </p>
        </section>

        <section className="help-section">
          <h3>음성 명령</h3>
          <p>"블라인드" 또는 "코딩"이라고 말하면 명령 대기 상태가 됩니다.</p>
          <ul>
            <li>"에디터" - 에디터로 이동</li>
            <li>"디버거 실행" - 디버깅 시작</li>
            <li>"다음 에러" - 다음 에러로 이동</li>
            <li>"현재 함수" - 현재 함수 읽기</li>
          </ul>
        </section>

        <section className="help-section">
          <h3>키보드 단축키</h3>
          <div className="shortcut-list">
            <span className="shortcut-key">Tab</span>
            <span>다음 레이아웃 (시계 방향)</span>

            <span className="shortcut-key">Shift+Tab</span>
            <span>이전 레이아웃 (반시계 방향)</span>

            <span className="shortcut-key">Escape</span>
            <span>중앙(에디터)으로 이동</span>

            <span className="shortcut-key">F1</span>
            <span>현재 레이아웃 도움말</span>

            <span className="shortcut-key">Ctrl+Alt+V</span>
            <span>음성 인식 토글</span>

            <span className="shortcut-key">Ctrl+Alt+R</span>
            <span>현재 내용 읽기</span>
          </div>
        </section>

        <button onClick={onClose} autoFocus>
          닫기 (Escape)
        </button>
      </div>
    </div>
  );
}

// 메인 앱 컴포넌트
function App() {
  const [state, setState] = useState<AppState>({
    currentDirection: SpiderDirection.CENTER,
    isListening: false,
    isAwake: false,
    lastFeedback: '',
    showHelp: false,
  });

  // 레이아웃 활성화
  const handleActivate = useCallback((direction: SpiderDirection) => {
    spiderLayout.navigateTo(direction);
    setState((prev) => ({ ...prev, currentDirection: direction }));

    const layout = SPIDER_LAYOUTS[direction];
    say(`${layout.name}: ${layout.description}`);
  }, []);

  // 키보드 이벤트
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ESC로 도움말 닫기
      if (e.key === 'Escape' && state.showHelp) {
        setState((prev) => ({ ...prev, showHelp: false }));
        return;
      }

      // F1으로 도움말 열기
      if (e.key === 'F1') {
        e.preventDefault();
        setState((prev) => ({ ...prev, showHelp: true }));
        return;
      }

      // Tab으로 레이아웃 이동
      if (e.key === 'Tab') {
        e.preventDefault();
        const layout = e.shiftKey
          ? spiderLayout.nextCounterClockwise()
          : spiderLayout.nextClockwise();
        setState((prev) => ({
          ...prev,
          currentDirection: spiderLayout.getCurrentDirection(),
        }));
        say(`${layout.name}`);
        return;
      }

      voiceController.handleKeyboard(e);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [state.showHelp]);

  // Electron IPC 이벤트
  useEffect(() => {
    const electronAPI = (window as unknown as { electronAPI?: {
      onToggleVoice: (cb: () => void) => void;
      onReadCurrent: (cb: () => void) => void;
      onShowHelp: (cb: () => void) => void;
    } }).electronAPI;

    if (electronAPI) {
      electronAPI.onToggleVoice(() => {
        if (state.isListening) {
          voiceController.stop();
        } else {
          voiceController.start();
        }
      });

      electronAPI.onReadCurrent(() => {
        const info = voiceController.getCurrentLayoutInfo();
        say(`${info.name}: ${info.description}`);
      });

      electronAPI.onShowHelp(() => {
        setState((prev) => ({ ...prev, showHelp: true }));
      });
    }
  }, [state.isListening]);

  // 앱 초기화
  useEffect(() => {
    // 시작 메시지
    setTimeout(() => {
      say('블라인드코딩 IDE가 시작되었습니다. 음성 명령을 사용하려면 블라인드 또는 코딩이라고 말씀하세요. 도움말은 F1키를 누르세요.');
    }, 1000);
  }, []);

  const directions: SpiderDirection[] = [
    SpiderDirection.NORTH_WEST,
    SpiderDirection.NORTH,
    SpiderDirection.NORTH_EAST,
    SpiderDirection.WEST,
    SpiderDirection.CENTER,
    SpiderDirection.EAST,
    SpiderDirection.SOUTH_WEST,
    SpiderDirection.SOUTH,
    SpiderDirection.SOUTH_EAST,
  ];

  return (
    <>
      <a href="#main-content" className="skip-link">
        메인 콘텐츠로 이동
      </a>

      <header className="header" role="banner">
        <h1>BlindCoding IDE</h1>
        <VoiceStatus isListening={state.isListening} isAwake={state.isAwake} />
        <button
          onClick={() => {
            if (state.isListening) {
              voiceController.stop();
              setState((prev) => ({ ...prev, isListening: false }));
            } else {
              voiceController.start();
              setState((prev) => ({ ...prev, isListening: true }));
            }
          }}
          aria-pressed={state.isListening}
        >
          {state.isListening ? '음성 중지' : '음성 시작'}
        </button>
      </header>

      <main id="main-content" className="main-container" role="main">
        {directions.map((direction) => (
          <LayoutPanel
            key={direction}
            direction={direction}
            isActive={state.currentDirection === direction}
            onActivate={() => handleActivate(direction)}
          />
        ))}
      </main>

      <footer className="status-bar" role="contentinfo">
        <div className="status-left">
          <span className="status-item">
            현재: {SPIDER_LAYOUTS[state.currentDirection].name}
          </span>
          <span className="status-item error">에러: 0</span>
          <span className="status-item warning">경고: 0</span>
        </div>
        <div>
          <button onClick={() => setState((prev) => ({ ...prev, showHelp: true }))}>
            도움말 (F1)
          </button>
        </div>
      </footer>

      {state.lastFeedback && (
        <div className="voice-feedback" role="status" aria-live="assertive">
          {state.lastFeedback}
        </div>
      )}

      {state.showHelp && (
        <HelpOverlay onClose={() => setState((prev) => ({ ...prev, showHelp: false }))} />
      )}
    </>
  );
}

// 앱 마운트
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
