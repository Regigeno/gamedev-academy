import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import { createGridHeroAPI, injectLoopGuard, Vec2 } from './helpers';

export interface RuntimeExecOptions {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
  isHtml5?: boolean;
}

export interface RuntimeExecOutput {
  gridActions: GridAction[];
  logs: string[];
  error?: string;
}

function extractHtml5Script(source: string): string {
  const scriptMatches = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
  if (scriptMatches.length > 0) {
    return scriptMatches.map((m) => m[1]).join('\n');
  }
  return source;
}

export function runJsOrHtml5(opts: RuntimeExecOptions): RuntimeExecOutput {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);

  const safeConsole = {
    log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    warn: (...args: unknown[]) => logs.push(`[warn] ${args.map((a) => String(a)).join(' ')}`),
    error: (...args: unknown[]) => logs.push(`[error] ${args.map((a) => String(a)).join(' ')}`),
  };

  const script = opts.isHtml5 ? extractHtml5Script(opts.code) : opts.code;
  const guarded = `{\n${injectLoopGuard(script)}\n}`;

  try {
    if (opts.mode === 'grid') {
      const fn = new Function('hero', 'console', 'print', 'Vector2', guarded);
      fn(hero, safeConsole, safeConsole.log, Vec2);
    } else if (opts.engine) {
      const engine = opts.engine;
      // Provide an HTML5 Canvas2D-compatible `ctx` and `canvas` wrapper for HTML5 lessons
      const recordedOps: Array<(ctx: CanvasRenderingContext2D) => void> = [];
      let currentFill = '#1cb0f6';
      let currentStroke = '#ffffff';
      let currentFont = '700 18px Nunito, sans-serif';
      let currentLineWidth = 2;

      const ctxProxy = {
        get fillStyle() {
          return currentFill;
        },
        set fillStyle(v: string) {
          currentFill = v;
        },
        get strokeStyle() {
          return currentStroke;
        },
        set strokeStyle(v: string) {
          currentStroke = v;
        },
        get font() {
          return currentFont;
        },
        set font(v: string) {
          currentFont = v;
        },
        get lineWidth() {
          return currentLineWidth;
        },
        set lineWidth(v: number) {
          currentLineWidth = v;
        },
        clearRect: () => {
          recordedOps.length = 0;
        },
        fillRect: (x: number, y: number, w: number, h: number) => {
          const color = currentFill;
          engine.drawRect(x, y, w, h, color);
        },
        strokeRect: (x: number, y: number, w: number, h: number) => {
          const color = currentStroke;
          const lw = currentLineWidth;
          engine.onDraw((c) => {
            c.strokeStyle = color;
            c.lineWidth = lw;
            c.strokeRect(x, y, w, h);
          });
        },
        fillText: (text: string, x: number, y: number) => {
          const color = currentFill;
          engine.drawText(text, x, y, color, 18);
        },
        beginPath: () => {},
        arc: (x: number, y: number, r: number) => {
          engine.drawCircle(x, y, r, currentFill);
        },
        fill: () => {},
        stroke: () => {},
      };

      const fakeCanvas = {
        width: engine.width,
        height: engine.height,
        getContext: () => ctxProxy,
      };
      const fakeDocument = {
        getElementById: () => fakeCanvas,
        querySelector: () => fakeCanvas,
      };

      const gameAPI = {
        width: engine.width,
        height: engine.height,
        setBackground: (c: string, g?: boolean) => engine.setBackground(c, g),
        spawnRect: (o: Record<string, unknown>) => engine.spawnRect(o),
        spawnCircle: (o: Record<string, unknown>) => engine.spawnCircle(o),
        spawnCoin: (x: number, y: number) => engine.spawnCoin(x, y),
        getEntities: (tag?: string) => engine.getEntities(tag),
        removeEntity: (e: never) => engine.removeEntity(e),
        collides: (a: never, b: never) => engine.collides(a, b),
        isKeyDown: (k: string) => engine.isKeyDown(k),
        addScore: (n: number) => engine.addScore(n),
        getScore: () => engine.getScore(),
        burstParticles: (x: number, y: number, c?: string) => engine.burstParticles(x, y, c),
        drawRect: (x: number, y: number, w: number, h: number, c?: string) =>
          engine.drawRect(x, y, w, h, c),
        drawCircle: (x: number, y: number, r: number, c?: string) =>
          engine.drawCircle(x, y, r, c),
        drawText: (t: string, x: number, y: number, c?: string, s?: number) =>
          engine.drawText(t, x, y, c, s),
        onUpdate: (cb: (dt: number) => void) => engine.onUpdate(cb),
        onDraw: (cb: (ctx: CanvasRenderingContext2D) => void) => engine.onDraw(cb),
      };

      const fn = new Function(
        'game',
        'hero',
        'canvas',
        'ctx',
        'document',
        'console',
        'print',
        'Vector2',
        'requestAnimationFrame',
        guarded,
      );
      fn(
        gameAPI,
        hero,
        fakeCanvas,
        ctxProxy,
        fakeDocument,
        safeConsole,
        safeConsole.log,
        Vec2,
        (cb: (dt: number) => void) => engine.onUpdate(cb),
      );
    }
  } catch (err) {
    return {
      gridActions,
      logs,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return { gridActions, logs };
}
