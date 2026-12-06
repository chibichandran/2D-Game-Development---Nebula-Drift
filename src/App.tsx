import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import { SoundEffectType } from './game/audio';
import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  GameState,
  GameplayStatus,
} from './game/types';
import { LEVEL_1 } from './game/levels';
import { MainMenu } from './components/MainMenu';
import { SettingsScreen } from './components/SettingsScreen';
import { HowToPlayScreen } from './components/HowToPlayScreen';
import { GameIntroScreen } from './components/GameIntroScreen';
import { GameplayOverlay } from './components/GameplayOverlay';
import { LevelOutcomeOverlay } from './components/LevelOutcomeOverlay';
import { PauseOverlay } from './components/PauseOverlay';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('MAIN_MENU');
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [settingsPersisted, setSettingsPersisted] = useState<boolean>(true);
  const [gameplayStatus, setGameplayStatus] = useState<GameplayStatus>({
    levelNumber: LEVEL_1.number,
    levelTitle: LEVEL_1.title,
    objective: LEVEL_1.objective,
    showObjective: true,
    inCurrent: false,
    failureCause: null,
    timeRemaining: null,
    timeLimitSeconds: null,
    score: 0,
    lastScoreAward: null,
    allLevelsCleared: false,
  });
  const [canvasError, setCanvasError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const engine = new GameEngine(canvas);
      engineRef.current = engine;

      if (!engine.hasRenderContext()) {
        setCanvasError(
          'Unable to initialize the 2D graphics canvas in this browser. Try refreshing or using a browser with HTML5 Canvas enabled.'
        );
      }

      const unsubState = engine.subscribeState((nextState) => {
        setGameState(nextState);
      });

      const unsubSettings = engine.subscribeSettings((nextSettings, persisted) => {
        setAudioSettings(nextSettings);
        setSettingsPersisted(persisted);
      });

      const unsubGameplay = engine.subscribeGameplay((status) => {
        setGameplayStatus(status);
      });

      engine.start();

      return () => {
        unsubState();
        unsubSettings();
        unsubGameplay();
        engine.destroy();
        engineRef.current = null;
      };
    } catch {
      setCanvasError('Unable to initialize the 2D graphics canvas in this browser.');
      return undefined;
    }
  }, []);

  const handleNavigate = useCallback((next: GameState) => {
    engineRef.current?.unlockAudio();
    engineRef.current?.setState(next);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AudioSettings>) => {
    engineRef.current?.updateSettings(patch);
  }, []);

  const handleResetSettings = useCallback(() => {
    engineRef.current?.resetSettings();
  }, []);

  const handlePlaySfx = useCallback((type: SoundEffectType) => {
    engineRef.current?.playSfx(type);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleCloseHowToPlay = useCallback(() => {
    engineRef.current?.returnFromHowToPlay();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restartLevel();
  }, []);

  const handleStartLevel = useCallback((levelNumber: 1 | 2) => {
    engineRef.current?.startLevel(levelNumber);
  }, []);

  const handleContinueToLevel2 = useCallback(() => {
    engineRef.current?.continueToNextLevel();
  }, []);

  const handleStartNewGame = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  return (
    <div className="relative h-screen h-dvh w-screen overflow-hidden bg-[#050814] text-[#EEF4FF]">
      {/* Persistent full-viewport HTML5 2D Canvas rendering foundation */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block h-full w-full"
      />

      {/* Graceful fallback message if Canvas initialization fails */}
      {canvasError && (
        <div
          role="alert"
          className="absolute inset-x-0 top-4 z-50 mx-auto max-w-md rounded-xl border border-amber-300/30 bg-[#121933]/95 px-4 py-3 text-center text-xs text-amber-100"
        >
          {canvasError}
        </div>
      )}

      {/* Active UI screen driven by the GameEngine state machine */}
      {gameState === 'MAIN_MENU' && (
        <MainMenu onNavigate={handleNavigate} onPlaySfx={handlePlaySfx} />
      )}

      {gameState === 'SETTINGS' && (
        <SettingsScreen
          settings={audioSettings}
          persisted={settingsPersisted}
          onUpdateSettings={handleUpdateSettings}
          onResetSettings={handleResetSettings}
          onBack={() => handleNavigate('MAIN_MENU')}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'HOW_TO_PLAY' && (
        <HowToPlayScreen
          onBack={handleCloseHowToPlay}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'GAME_INTRO' && (
        <GameIntroScreen
          onNavigate={handleNavigate}
          onStartLevel={handleStartLevel}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'PLAYING' && (
        <GameplayOverlay
          status={gameplayStatus}
          onPause={handlePause}
          onRestart={handleRestart}
          onExitToMenu={() => handleNavigate('MAIN_MENU')}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseOverlay
          levelNumber={gameplayStatus.levelNumber}
          levelTitle={gameplayStatus.levelTitle}
          score={gameplayStatus.score}
          timeRemaining={gameplayStatus.timeRemaining}
          onResume={handleResume}
          onExitToMenu={() => handleNavigate('MAIN_MENU')}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'LEVEL_COMPLETE' && (
        <LevelOutcomeOverlay
          variant="complete"
          levelNumber={gameplayStatus.levelNumber}
          levelTitle={gameplayStatus.levelTitle}
          score={gameplayStatus.score}
          scoreAward={gameplayStatus.lastScoreAward}
          allLevelsCleared={gameplayStatus.allLevelsCleared}
          timeRemaining={gameplayStatus.timeRemaining}
          onRetry={handleRestart}
          onContinueToLevel2={handleContinueToLevel2}
          onStartNewGame={handleStartNewGame}
          onExitToMenu={() => handleNavigate('MAIN_MENU')}
          onPlaySfx={handlePlaySfx}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <LevelOutcomeOverlay
          variant="failed"
          levelNumber={gameplayStatus.levelNumber}
          levelTitle={gameplayStatus.levelTitle}
          score={gameplayStatus.score}
          failureCause={gameplayStatus.failureCause}
          onRetry={handleRestart}
          onContinueToLevel2={handleContinueToLevel2}
          onStartNewGame={handleStartNewGame}
          onExitToMenu={() => handleNavigate('MAIN_MENU')}
          onPlaySfx={handlePlaySfx}
        />
      )}
    </div>
  );
}
