import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import type { LuauSceneNode } from '../types';
import { createGridHeroAPI, injectLoopGuard, Vec2 } from './helpers';

function transpileLuaExpr(expr: string): string {
  let s = expr;
  // Convert Lua method call `obj:Method(args)` -> `obj.Method(args)`
  s = s.replace(/([a-zA-Z_][\w.]*):([a-zA-Z_]\w*)\s*\(/g, '$1.$2(');
  // String concat `..` -> `+`
  s = s.replace(/\.\./g, '+');
  // Not equal `~=` -> `!==`
  s = s.replace(/~=/g, '!==');
  // Logical operators
  s = s.replace(/\band\b/g, '&&');
  s = s.replace(/\bor\b/g, '||');
  s = s.replace(/\bnot\s+/g, '!');
  s = s.replace(/\bnil\b/g, 'null');
  // Length `#arr` -> `arr.length`
  s = s.replace(/#([a-zA-Z_]\w*)/g, '$1.length');
  return s;
}

export function transpileLuaOrLuauToJs(source: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];

  for (const raw of lines) {
    let line = raw.replace(/--.*$/, '').trim();
    if (!line) continue;

    // Strip Luau type annotations in local declarations: `local speed: number = 10`
    line = line.replace(
      /^local\s+([a-zA-Z_]\w*)\s*:\s*[a-zA-Z_][\w<>|?]*\s*=/,
      'local $1 =',
    );
    // Strip Luau parameter types: `function(dt: number)` -> `function(dt)`
    line = line.replace(/([a-zA-Z_]\w*)\s*:\s*(?:number|string|boolean|any|Vector2|Part)\b/g, '$1');

    // Anonymous callback: `:Connect(function(dt)`
    if (/\.Connect\(function\s*\([^)]*\)$/.test(transpileLuaExpr(line))) {
      out.push(`${transpileLuaExpr(line)} {`);
      continue;
    }
    if (line === 'end)') {
      out.push('});');
      continue;
    }
    if (line === 'end') {
      out.push('}');
      continue;
    }
    if (line === 'else') {
      out.push('} else {');
      continue;
    }

    // elseif cond then
    const elseifMatch = line.match(/^elseif\s+(.+)\s+then$/);
    if (elseifMatch) {
      out.push(`} else if (${transpileLuaExpr(elseifMatch[1])}) {`);
      continue;
    }

    // Single-line if: `if cond then stmt end`
    const singleIf = line.match(/^if\s+(.+?)\s+then\s+(.+?)\s+end$/);
    if (singleIf) {
      out.push(`if (${transpileLuaExpr(singleIf[1])}) { ${transpileLuaExpr(singleIf[2])}; }`);
      continue;
    }

    // Multi-line if: `if cond then`
    const ifMatch = line.match(/^if\s+(.+)\s+then$/);
    if (ifMatch) {
      out.push(`if (${transpileLuaExpr(ifMatch[1])}) {`);
      continue;
    }

    // Numeric for: `for i = 1, 5 do` or `for i = 1, 10, 2 do`
    const forNum = line.match(/^for\s+([a-zA-Z_]\w*)\s*=\s*([^,]+),\s*([^,]+)(?:,\s*(.+))?\s+do$/);
    if (forNum) {
      const [, v, start, end, step] = forNum;
      const st = step ? transpileLuaExpr(step) : '1';
      out.push(`for (let ${v} = ${transpileLuaExpr(start)}; ${v} <= ${transpileLuaExpr(end)}; ${v} += ${st}) {`);
      continue;
    }

    // while cond do
    const whileMatch = line.match(/^while\s+(.+)\s+do$/);
    if (whileMatch) {
      out.push(`while (${transpileLuaExpr(whileMatch[1])}) {`);
      continue;
    }

    // function love.update(dt) or local function foo(x)
    const fnMatch = line.match(/^(?:local\s+)?function\s+([a-zA-Z_][\w.]*)\s*\(([^)]*)\)$/);
    if (fnMatch) {
      const [, name, args] = fnMatch;
      if (name.includes('.')) {
        out.push(`${name} = function(${args}) {`);
      } else {
        out.push(`function ${name}(${args}) {`);
      }
      continue;
    }

    // local x = ...
    const localMatch = line.match(/^local\s+([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (localMatch) {
      out.push(`let ${localMatch[1]} = ${transpileLuaExpr(localMatch[2])};`);
      continue;
    }

    out.push(`${transpileLuaExpr(line)};`);
  }

  return out.join('\n');
}

export function runLua(opts: {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);
  const print = (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' '));

  const love: Record<string, unknown> = {
    load: null,
    update: null,
    draw: null,
    graphics: {
      setColor: (_r: number, _g: number, _b: number) => {},
      rectangle: (_mode: string, x: number, y: number, w: number, h: number, color = '#1cb0f6') => {
        opts.engine?.drawRect(x, y, w, h, color);
      },
      circle: (_mode: string, x: number, y: number, r: number, color = '#ffc800') => {
        opts.engine?.drawCircle(x, y, r, color);
      },
      print: (text: string, x: number, y: number) => {
        opts.engine?.drawText(text, x, y, '#ffffff');
      },
    },
    keyboard: {
      isDown: (k: string) => opts.engine?.isKeyDown(k) ?? false,
    },
  };

  const game = opts.engine
    ? {
        spawnRect: (x: number, y: number, w = 40, h = 40, color = '#58cc02', tag = 'rect') =>
          opts.engine!.spawnRect({ x, y, w, h, color, tag }),
        spawnCircle: (x: number, y: number, r = 16, color = '#ffc800', tag = 'circle') =>
          opts.engine!.spawnCircle({ x, y, r, color, tag }),
        spawnCoin: (x: number, y: number) => opts.engine!.spawnCoin(x, y),
        collides: (a: never, b: never) => opts.engine!.collides(a, b),
        addScore: (n: number) => opts.engine!.addScore(n),
        isKeyDown: (k: string) => opts.engine!.isKeyDown(k),
      }
    : null;

  try {
    const js = `{\n${injectLoopGuard(transpileLuaOrLuauToJs(opts.code))}\n}`;
    const fn = new Function('hero', 'love', 'game', 'print', 'math', 'Vector2', js);
    fn(hero, love, game, print, Math, Vec2);

    if (typeof love.load === 'function') (love.load as () => void)();
    if (opts.engine && typeof love.update === 'function') {
      opts.engine.onUpdate(love.update as (dt: number) => void);
    }
    if (opts.engine && typeof love.draw === 'function') {
      opts.engine.onDraw(() => (love.draw as () => void)());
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

export function runLuau(opts: {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
  onSceneUpdate?: (nodes: LuauSceneNode[]) => void;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);
  const print = (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' '));
  const warn = (...args: unknown[]) => logs.push(`[warn] ${args.map((a) => String(a)).join(' ')}`);

  const sceneParts: LuauSceneNode[] = [];
  const syncScene = () => {
    opts.onSceneUpdate?.([
      {
        id: 'workspace-root',
        name: 'Workspace',
        className: 'Workspace',
        children: [
          ...sceneParts,
          { id: 'main-script', name: 'GameScript', className: 'Script' },
        ],
      },
    ]);
  };

  const Color3 = {
    fromRGB: (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`,
  };

  const workspace: Record<string, unknown> = {};

  const Instance = {
    new: (className: string) => {
      const entity = opts.engine
        ? opts.engine.spawnRect({
            x: 120 + sceneParts.length * 60,
            y: 160,
            w: 44,
            h: 44,
            color: className === 'Coin' ? '#ffc800' : '#1cb0f6',
            tag: className.toLowerCase(),
            anchored: true,
          })
        : null;

      const node: LuauSceneNode = {
        id: `part_${sceneParts.length + 1}`,
        name: `${className}${sceneParts.length + 1}`,
        className: (className === 'Coin' ? 'Coin' : 'Part') as LuauSceneNode['className'],
        x: entity?.x ?? 120,
        y: entity?.y ?? 160,
        w: entity?.w ?? 44,
        h: entity?.h ?? 44,
        color: entity?.color ?? '#1cb0f6',
        anchored: true,
        canCollide: true,
        transparency: 0,
      };
      sceneParts.push(node);

      const partObj = {
        get Name() {
          return node.name;
        },
        set Name(v: string) {
          node.name = v;
          if (entity) entity.label = v;
          workspace[v] = partObj;
          syncScene();
        },
        get Position() {
          return new Vec2(entity?.x ?? node.x ?? 0, entity?.y ?? node.y ?? 0);
        },
        set Position(v: Vec2) {
          node.x = v.x;
          node.y = v.y;
          if (entity) {
            entity.x = v.x;
            entity.y = v.y;
          }
          syncScene();
        },
        get Size() {
          return new Vec2(entity?.w ?? node.w ?? 44, entity?.h ?? node.h ?? 44);
        },
        set Size(v: Vec2) {
          node.w = v.x;
          node.h = v.y;
          if (entity) {
            entity.w = v.x;
            entity.h = v.y;
          }
          syncScene();
        },
        get Color(): string {
          return node.color ?? '#1cb0f6';
        },
        set Color(v: string) {
          node.color = v;
          if (entity) entity.color = v;
          syncScene();
        },
        get Anchored(): boolean {
          return node.anchored ?? true;
        },
        set Anchored(v: boolean) {
          node.anchored = v;
          if (entity) {
            entity.anchored = v;
            if (!v) entity.gravity = 420;
          }
          syncScene();
        },
        get Parent() {
          return workspace;
        },
        set Parent(_p: unknown) {
          syncScene();
        },
        _entity: entity,
      };

      syncScene();
      return partObj;
    },
  };

  const RunService = {
    Heartbeat: {
      Connect: (cb: (dt: number) => void) => {
        opts.engine?.onUpdate((dt) => {
          cb(dt);
          for (const p of sceneParts) {
            const match = opts.engine?.getEntities().find((e) => e.label === p.name);
            if (match) {
              p.x = Math.round(match.x);
              p.y = Math.round(match.y);
            }
          }
        });
      },
    },
  };

  const UserInputService = {
    IsKeyDown: (k: string) => opts.engine?.isKeyDown(k) ?? false,
  };

  const game = {
    GetService: (name: string) => {
      if (name === 'RunService') return RunService;
      if (name === 'UserInputService') return UserInputService;
      return {};
    },
    addScore: (n: number) => opts.engine?.addScore(n),
    spawnCoin: (x: number, y: number) => opts.engine?.spawnCoin(x, y),
    collides: (a: { _entity?: unknown }, b: { _entity?: unknown }) =>
      opts.engine && a?._entity && b?._entity
        ? opts.engine.collides(a._entity as never, b._entity as never)
        : false,
  };

  try {
    const js = `{\n${injectLoopGuard(transpileLuaOrLuauToJs(opts.code))}\n}`;
    const fn = new Function(
      'hero',
      'workspace',
      'Instance',
      'Vector2',
      'Color3',
      'RunService',
      'UserInputService',
      'game',
      'print',
      'warn',
      'math',
      js,
    );
    fn(hero, workspace, Instance, Vec2, Color3, RunService, UserInputService, game, print, warn, Math);
    syncScene();
  } catch (err) {
    return {
      gridActions,
      logs,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return { gridActions, logs };
}
