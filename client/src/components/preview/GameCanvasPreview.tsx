import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Gamepad2,
  Play,
  RotateCcw,
  Square,
  StepForward,
} from 'lucide-react';
import type { GridSnapshot, GridWorldEngine } from '../../engine/GridWorldEngine';
import type { FreeformCanvasEngine, FreeformTelemetry } from '../../engine/FreeformCanvasEngine';
import type { CanvasMode } from '../../types';

interface GameCanvasPreviewProps {
  mode: CanvasMode;
  gridEngine?: GridWorldEngine | null;
  gridSnapshot?: GridSnapshot | null;
  stepIndex?: number;
  totalSteps?: number;
  onStepChange?: (idx: number) => void;
  freeformEngine?: FreeformCanvasEngine | null;
  freeformTelemetry?: FreeformTelemetry | null;
  isRunning: boolean;
  onRun: () => void;
  onStop?: () => void;
  onReset: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  scratchStyle?: boolean;
}

export const GameCanvasPreview: React.FC<GameCanvasPreviewProps> = ({
  mode,
  gridEngine,
  gridSnapshot,
  stepIndex = 0,
  totalSteps = 0,
  onStepChange,
  freeformEngine,
  freeformTelemetry,
  isRunning,
  onRun,
  onStop,
  onReset,
  canvasRef,
  scratchStyle = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Redraw grid snapshot whenever it changes
  useEffect(() => {
    if (mode !== 'grid' || !gridEngine || !gridSnapshot || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      gridEngine.render(ctx, canvasRef.current.width, canvasRef.current.height, gridSnapshot);
    }
  }, [mode, gridEngine, gridSnapshot, canvasRef]);

  // Draw initial blank backdrop for freeform mode
  useEffect(() => {
    if (mode !== 'freeform' || !freeformEngine || !canvasRef.current || isRunning) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      freeformEngine.render(ctx);
    }
  }, [mode, freeformEngine, canvasRef, isRunning]);

  // Keyboard listener when in freeform mode
  useEffect(() => {
    if (mode !== 'freeform' || !freeformEngine) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.closest('.monaco-editor'))
      ) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      freeformEngine.setKeyDown(e.key, true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      freeformEngine.setKeyDown(e.key, false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, freeformEngine]);

  const holdKey = (key: string, down: boolean) => {
    freeformEngine?.setKeyDown(key, down);
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col rounded-2xl border-2 border-studio-border bg-studio-panel overflow-hidden"
    >
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-studio-card border-b border-studio-border">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-duo-blue" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            {scratchStyle
              ? 'Scratch 2D Stage'
              : mode === 'grid'
                ? '2D Grid World'
                : '60fps 2D Game Canvas'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRun}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-duo-green hover:brightness-110 active:translate-y-0.5 text-slate-950 font-extrabold text-xs shadow-duo-green transition"
          >
            {scratchStyle ? <Flag className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {scratchStyle ? 'Green Flag' : 'Run'}
          </button>
          {mode === 'freeform' && onStop && (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-duo-red/20 hover:bg-duo-red/30 text-duo-red border border-duo-red/40 font-bold text-xs transition"
              title="Stop game loop"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-studio-panel hover:bg-studio-hover text-slate-300 border border-studio-border font-bold text-xs transition"
            title="Reset stage"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative bg-[#070d14] flex items-center justify-center p-2">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full max-w-[600px] aspect-[3/2] rounded-xl border border-studio-border/80 bg-[#0b1220]"
        />
      </div>

      {/* Grid Step Debugger Bar */}
      {mode === 'grid' && gridSnapshot && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-studio-card border-t border-studio-border text-xs">
          <div className="flex items-center gap-3 font-mono text-slate-300">
            <span>
              Pos: <strong className="text-duo-green">({gridSnapshot.hero.x}, {gridSnapshot.hero.y})</strong>
            </span>
            <span>
              Gems: <strong className="text-duo-gold">{gridSnapshot.coinsCollected}/{gridSnapshot.totalCoins}</strong>
            </span>
            <span>
              Steps: <strong className="text-duo-blue">{gridSnapshot.steps}</strong>
            </span>
          </div>

          {totalSteps > 0 && onStepChange && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                disabled={stepIndex <= 0}
                className="p-1 rounded-lg bg-studio-panel border border-studio-border disabled:opacity-40 hover:bg-studio-hover"
                title="Previous step"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                <StepForward className="w-3 h-3 text-duo-blue" />
                {stepIndex}/{totalSteps}
              </span>
              <button
                type="button"
                onClick={() => onStepChange(Math.min(totalSteps, stepIndex + 1))}
                disabled={stepIndex >= totalSteps}
                className="p-1 rounded-lg bg-studio-panel border border-studio-border disabled:opacity-40 hover:bg-studio-hover"
                title="Next step"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="w-full text-[11px] text-slate-400 truncate">
            {gridSnapshot.statusMessage}
          </div>
        </div>
      )}

      {/* Freeform Controls & Telemetry Bar */}
      {mode === 'freeform' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-studio-card border-t border-studio-border text-xs">
          <div className="flex items-center gap-3 font-mono text-slate-300">
            <span>
              Entities: <strong className="text-duo-blue">{freeformTelemetry?.entityCount ?? 0}</strong>
            </span>
            <span>
              Score: <strong className="text-duo-gold">{freeformTelemetry?.score ?? 0}</strong>
            </span>
            <span>
              Loop: <strong className={freeformTelemetry?.hasUpdateLoop ? 'text-duo-green' : 'text-slate-500'}>
                {freeformTelemetry?.hasUpdateLoop ? '60 FPS' : 'Static'}
              </strong>
            </span>
          </div>

          {/* Virtual D-Pad for easy input testing */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400 mr-1 hidden sm:inline">Keys (WASD/Arrows):</span>
            {([
              ['ArrowLeft', '←'],
              ['ArrowUp', '↑'],
              ['ArrowDown', '↓'],
              ['ArrowRight', '→'],
              [' ', 'Space'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onMouseDown={() => holdKey(key, true)}
                onMouseUp={() => holdKey(key, false)}
                onMouseLeave={() => holdKey(key, false)}
                onTouchStart={() => holdKey(key, true)}
                onTouchEnd={() => holdKey(key, false)}
                className="px-2 py-1 rounded-lg bg-studio-panel hover:bg-studio-hover active:bg-duo-blue active:text-slate-950 border border-studio-border text-[11px] font-bold select-none"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
