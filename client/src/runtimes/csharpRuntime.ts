import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import { createGridHeroAPI, injectLoopGuard, Vec2 } from './helpers';

export function transpileCSharpToJs(source: string): string {
  let s = source.replace(/\r\n/g, '\n');

  // Remove using directives & namespace wrappers
  s = s.replace(/^\s*using\s+[^;]+;\s*$/gm, '');
  // Float literal suffix: `2.5f` or `120f` -> `2.5` / `120`
  s = s.replace(/\b(\d+(?:\.\d+)?)[fFdD]\b/g, '$1');
  // Interpolated C# strings `$"Score: {score}"` -> `` `Score: ${score}` ``
  s = s.replace(/\$"([^"]*)"/g, (_, inner: string) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
  // Access modifiers
  s = s.replace(/\b(public|private|protected|internal|override|virtual|readonly)\s+/g, '');
  // Method declarations: `void Update(float dt)` -> `function Update(dt)`
  s = s.replace(
    /\b(?:void|int|float|double|bool|string|Vector2)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g,
    (_, name: string, params: string) => {
      const clean = params
        .split(',')
        .map((p) => p.trim().split(/\s+/).pop() || '')
        .filter(Boolean)
        .join(', ');
      return `function ${name}(${clean}) {`;
    },
  );
  // Typed variable declarations: `int speed = 5;` -> `let speed = 5;`
  s = s.replace(
    /\b(?:int|float|double|bool|string|Vector2|var)\s+([A-Za-z_]\w*)\s*=/g,
    'let $1 =',
  );
  // `for (int i = 0; ...)` -> `for (let i = 0; ...)`
  s = s.replace(/for\s*\(\s*(?:int|float|var)\s+/g, 'for (let ');
  // `foreach (var x in arr)` -> `for (const x of arr)`
  s = s.replace(/foreach\s*\(\s*(?:var|int|float|string|[A-Za-z_]\w*)\s+([A-Za-z_]\w*)\s+in\s+([^)]+)\)/g, 'for (const $1 of $2)');
  // `new Vector2(x, y)` works directly with Vec2 class

  // Auto-hook C# game lifecycle methods if defined
  s += '\nif (typeof Start === "function") Start();';
  s += '\nif (typeof Update === "function" && game) game.OnUpdate(Update);';
  s += '\nif (typeof Draw === "function" && game) game.OnDraw(Draw);';

  return s;
}

export function runCSharp(opts: {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);

  const Console = {
    WriteLine: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    Write: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
  };

  const Input = {
    GetKey: (k: string) => opts.engine?.isKeyDown(k) ?? false,
  };

  const game = opts.engine
    ? {
        Width: opts.engine.width,
        Height: opts.engine.height,
        SpawnRect: (x: number, y: number, w = 40, h = 40, color = '#58cc02', tag = 'rect') =>
          opts.engine!.spawnRect({ x, y, w, h, color, tag }),
        SpawnCircle: (x: number, y: number, r = 16, color = '#ffc800', tag = 'circle') =>
          opts.engine!.spawnCircle({ x, y, r, color, tag }),
        SpawnCoin: (x: number, y: number) => opts.engine!.spawnCoin(x, y),
        Collides: (a: never, b: never) => opts.engine!.collides(a, b),
        AddScore: (n: number) => opts.engine!.addScore(n),
        BurstParticles: (x: number, y: number, c?: string) => opts.engine!.burstParticles(x, y, c),
        DrawRect: (x: number, y: number, w: number, h: number, c?: string) =>
          opts.engine!.drawRect(x, y, w, h, c),
        DrawCircle: (x: number, y: number, r: number, c?: string) =>
          opts.engine!.drawCircle(x, y, r, c),
        DrawText: (t: string, x: number, y: number, c?: string) =>
          opts.engine!.drawText(t, x, y, c),
        OnUpdate: (cb: (dt: number) => void) => opts.engine!.onUpdate(cb),
        OnDraw: (cb: (ctx: CanvasRenderingContext2D) => void) => opts.engine!.onDraw(cb),
      }
    : null;

  try {
    const js = `{\n${injectLoopGuard(transpileCSharpToJs(opts.code))}\n}`;
    const fn = new Function('hero', 'game', 'Console', 'Input', 'Vector2', 'MathF', 'Math', js);
    fn(hero, game, Console, Input, Vec2, Math, Math);
  } catch (err) {
    return {
      gridActions,
      logs,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return { gridActions, logs };
}
