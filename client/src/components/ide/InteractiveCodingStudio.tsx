import React, { useEffect, useRef, useState } from 'react';
import { FreeformCanvasEngine, type FreeformTelemetry } from '../../engine/FreeformCanvasEngine';
import { GridWorldEngine, type GridSnapshot } from '../../engine/GridWorldEngine';
import { executeLanguageCode } from '../../runtimes';
import type {
  CanvasMode,
  GodotSceneNode,
  GridWorldConfig,
  LanguageId,
  LuauSceneNode,
  RunTelemetry,
  ScratchBlock,
} from '../../types';
import { GameCanvasPreview } from '../preview/GameCanvasPreview';
import { GodotGDScriptIDE } from './GodotGDScriptIDE';
import { LuauStudioIDE } from './LuauStudioIDE';
import { MonacoCodeIDE } from './MonacoCodeIDE';
import { ScratchWorkspace } from './ScratchWorkspace';

const DEFAULT_LUAU_SCENE: LuauSceneNode[] = [
  {
    id: 'workspace-root',
    name: 'Workspace',
    className: 'Workspace',
    children: [
      { id: 'spawn-part', name: 'Baseplate', className: 'Part', x: 0, y: 360, w: 600, h: 40, color: '#334155', anchored: true },
      { id: 'main-script', name: 'GameScript', className: 'Script' },
    ],
  },
];

const DEFAULT_GODOT_SCENE: GodotSceneNode[] = [
  {
    id: 'main-node',
    name: 'Main',
    nodeType: 'Node2D',
    children: [
      {
        id: 'player-node',
        name: 'Player',
        nodeType: 'CharacterBody2D',
        x: 120,
        y: 180,
        vx: 0,
        vy: 0,
        scriptAttached: true,
        children: [
          { id: 'sprite-node', name: 'Sprite2D', nodeType: 'Sprite2D' },
          { id: 'col-node', name: 'CollisionShape2D', nodeType: 'CollisionShape2D' },
        ],
      },
    ],
  },
];

const MONACO_LANG_MAP: Record<LanguageId, { label: string; monaco: string }> = {
  python: { label: 'Python 3', monaco: 'python' },
  javascript: { label: 'JavaScript', monaco: 'javascript' },
  html5: { label: 'HTML5 Canvas', monaco: 'html' },
  csharp: { label: 'C# (2D Game)', monaco: 'csharp' },
  lua: { label: 'Lua (LÖVE2D)', monaco: 'lua' },
  scratch: { label: 'Scratch', monaco: 'plaintext' },
  luau: { label: 'Luau', monaco: 'lua' },
  gdscript: { label: 'GDScript', monaco: 'python' },
};

interface InteractiveCodingStudioProps {
  languageId: LanguageId;
  mode: CanvasMode;
  code: string;
  onCodeChange: (code: string) => void;
  starterCode: string;
  blocks?: ScratchBlock[];
  onBlocksChange?: (blocks: ScratchBlock[]) => void;
  starterBlocks?: ScratchBlock[];
  gridConfig?: GridWorldConfig;
  initialLuauScene?: LuauSceneNode[];
  initialGodotScene?: GodotSceneNode[];
  onTelemetry?: (telemetry: RunTelemetry) => void;
}

export const InteractiveCodingStudio: React.FC<InteractiveCodingStudioProps> = ({
  languageId,
  mode,
  code,
  onCodeChange,
  starterCode,
  blocks = [],
  onBlocksChange,
  starterBlocks = [],
  gridConfig,
  initialLuauScene,
  initialGodotScene,
  onTelemetry,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridEngineRef = useRef<GridWorldEngine | null>(null);
  const freeformEngineRef = useRef<FreeformCanvasEngine | null>(null);
  const playbackTimerRef = useRef<number | null>(null);

  const [gridSnapshot, setGridSnapshot] = useState<GridSnapshot | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);
  const [freeformTelemetry, setFreeformTelemetry] = useState<FreeformTelemetry | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | undefined>(undefined);
  const [luauScene, setLuauScene] = useState<LuauSceneNode[]>(initialLuauScene ?? DEFAULT_LUAU_SCENE);
  const [godotScene, setGodotScene] = useState<GodotSceneNode[]>(
    initialGodotScene ?? DEFAULT_GODOT_SCENE,
  );

  // Initialize or re-initialize engines when mode or gridConfig changes
  useEffect(() => {
    if (playbackTimerRef.current) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    freeformEngineRef.current?.stop();
    setIsRunning(false);
    setLogs([]);
    setError(undefined);

    if (mode === 'grid') {
      const cfg: GridWorldConfig = gridConfig ?? {
        cols: 7,
        rows: 5,
        start: { x: 1, y: 2 },
        goal: { x: 5, y: 2 },
        coins: [{ x: 3, y: 2 }],
        theme: 'cyber',
      };
      const ge = new GridWorldEngine(cfg);
      gridEngineRef.current = ge;
      const snap = ge.reset();
      setGridSnapshot(snap);
      setStepIndex(0);
      setTotalSteps(0);
    } else {
      const fe = new FreeformCanvasEngine({
        onTelemetry: (t) => {
          setFreeformTelemetry(t);
          onTelemetry?.({
            logs: [],
            freeformState: t,
          });
        },
        onLog: (m) => setLogs((prev) => [...prev, m]),
        onError: (e) => setError(e),
      });
      freeformEngineRef.current = fe;
      setFreeformTelemetry(fe.getTelemetry());
    }

    return () => {
      if (playbackTimerRef.current) window.clearInterval(playbackTimerRef.current);
      freeformEngineRef.current?.stop();
    };
  }, [mode, gridConfig]);

  const handleStop = () => {
    if (playbackTimerRef.current) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    freeformEngineRef.current?.stop();
    setIsRunning(false);
  };

  const handleResetStage = () => {
    handleStop();
    setLogs([]);
    setError(undefined);
    if (mode === 'grid' && gridEngineRef.current) {
      const snap = gridEngineRef.current.reset();
      setGridSnapshot(snap);
      setStepIndex(0);
      setTotalSteps(0);
    } else if (mode === 'freeform' && freeformEngineRef.current) {
      freeformEngineRef.current.reset();
      setFreeformTelemetry(freeformEngineRef.current.getTelemetry());
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) freeformEngineRef.current.render(ctx);
    }
  };

  const handleRun = () => {
    handleStop();
    setLogs([]);
    setError(undefined);

    if (mode === 'grid' && gridEngineRef.current) {
      const res = executeLanguageCode({
        languageId,
        mode: 'grid',
        code,
        blocks,
        onLuauScene: setLuauScene,
        onGodotScene: setGodotScene,
      });

      setLogs(res.logs);
      setError(res.error);

      const timeline = gridEngineRef.current.simulateActions(res.gridActions);
      const finalSnap = timeline[timeline.length - 1];
      setTotalSteps(timeline.length - 1);

      onTelemetry?.({
        logs: res.logs,
        error: res.error,
        gridState: {
          hero: finalSnap.hero,
          reachedGoal: finalSnap.reachedGoal,
          coinsCollected: finalSnap.coinsCollected,
          totalCoins: finalSnap.totalCoins,
          hitHazard: finalSnap.hitHazard,
          steps: finalSnap.steps,
          saidMessages: finalSnap.saidMessages,
        },
      });

      if (timeline.length <= 1) {
        setGridSnapshot(finalSnap);
        setStepIndex(0);
        return;
      }

      // Animate step by step
      setIsRunning(true);
      let idx = 0;
      setGridSnapshot(timeline[0]);
      setStepIndex(0);
      playbackTimerRef.current = window.setInterval(() => {
        idx += 1;
        if (idx >= timeline.length) {
          if (playbackTimerRef.current) window.clearInterval(playbackTimerRef.current);
          playbackTimerRef.current = null;
          setIsRunning(false);
          return;
        }
        setGridSnapshot(timeline[idx]);
        setStepIndex(idx);
      }, 240);
      return;
    }

    // Freeform 60fps mode
    const engine = freeformEngineRef.current;
    const ctx = canvasRef.current?.getContext('2d');
    if (!engine || !ctx) return;

    engine.reset();
    const res = executeLanguageCode({
      languageId,
      mode: 'freeform',
      code,
      blocks,
      engine,
      onLuauScene: setLuauScene,
      onGodotScene: setGodotScene,
    });

    setLogs(res.logs);
    setError(res.error);

    if (!res.error) {
      setIsRunning(true);
      engine.start(ctx);
    } else {
      engine.render(ctx);
    }

    const tele = engine.getTelemetry();
    setFreeformTelemetry(tele);
    onTelemetry?.({
      logs: res.logs,
      error: res.error,
      freeformState: tele,
    });
  };

  const handleStepChange = (idx: number) => {
    if (!gridEngineRef.current) return;
    const snap = gridEngineRef.current.setStepIndex(idx);
    setGridSnapshot(snap);
    setStepIndex(idx);
  };

  const langInfo = MONACO_LANG_MAP[languageId];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <div className="xl:col-span-7">
        {languageId === 'scratch' ? (
          <ScratchWorkspace
            mode={mode}
            blocks={blocks}
            onChange={(b) => onBlocksChange?.(b)}
            onResetBlocks={() => onBlocksChange?.(starterBlocks)}
          />
        ) : languageId === 'luau' ? (
          <LuauStudioIDE
            code={code}
            onChange={onCodeChange}
            onResetCode={() => onCodeChange(starterCode)}
            sceneNodes={luauScene}
            logs={logs}
            error={error}
          />
        ) : languageId === 'gdscript' ? (
          <GodotGDScriptIDE
            code={code}
            onChange={onCodeChange}
            onResetCode={() => onCodeChange(starterCode)}
            sceneNodes={godotScene}
            logs={logs}
            error={error}
          />
        ) : (
          <MonacoCodeIDE
            languageLabel={langInfo.label}
            monacoLanguage={langInfo.monaco}
            code={code}
            onChange={onCodeChange}
            onResetCode={() => onCodeChange(starterCode)}
            logs={logs}
            error={error}
          />
        )}
      </div>

      <div className="xl:col-span-5">
        <GameCanvasPreview
          mode={mode}
          gridEngine={gridEngineRef.current}
          gridSnapshot={gridSnapshot}
          stepIndex={stepIndex}
          totalSteps={totalSteps}
          onStepChange={handleStepChange}
          freeformEngine={freeformEngineRef.current}
          freeformTelemetry={freeformTelemetry}
          isRunning={isRunning}
          onRun={handleRun}
          onStop={handleStop}
          onReset={handleResetStage}
          canvasRef={canvasRef}
          scratchStyle={languageId === 'scratch'}
        />
      </div>
    </div>
  );
};
