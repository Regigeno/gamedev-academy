import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import { createGridHeroAPI, injectLoopGuard, Vec2 } from './helpers';

function transpilePythonExpr(expr: string): string {
  let s = expr;
  // f-strings: f"Score: {score}" -> `Score: ${score}`
  s = s.replace(/f"([^"]*)"/g, (_, inner: string) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
  s = s.replace(/f'([^']*)'/g, (_, inner: string) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
  // Python ternary: `a if cond else b` -> `(cond ? a : b)`
  s = s.replace(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/, '($2 ? $1 : $3)');
  // Python booleans & None
  s = s.replace(/\bTrue\b/g, 'true');
  s = s.replace(/\bFalse\b/g, 'false');
  s = s.replace(/\bNone\b/g, 'null');
  s = s.replace(/\band\b/g, '&&');
  s = s.replace(/\bor\b/g, '||');
  s = s.replace(/\bnot\s+/g, '!');
  // Integer division
  s = s.replace(/\/\//g, '/');
  return s;
}

export function transpilePythonToJs(source: string): string {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const indentStack: number[] = [0];
  const declaredVars = new Set<string>();

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    // Strip trailing # comments outside quotes
    const codeLine = trimmed.replace(/\s+#[^"'`]*$/, '');
    const indent = rawLine.search(/\S/);

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    if (codeLine.startsWith('import ') || codeLine.startsWith('from ')) {
      continue;
    }

    // def name(args):
    const defMatch = codeLine.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:/);
    if (defMatch) {
      const [, name, args] = defMatch;
      const cleanArgs = args
        .split(',')
        .map((a) => a.trim().split(':')[0].trim())
        .filter((a) => a && a !== 'self')
        .join(', ');
      out.push(`function ${name}(${cleanArgs}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // class Name:
    const classMatch = codeLine.match(/^class\s+([a-zA-Z_]\w*)(?:\([^)]*\))?\s*:/);
    if (classMatch) {
      out.push(`class ${classMatch[1]} {`);
      indentStack.push(indent + 1);
      continue;
    }

    // for i in range(...):
    const forRangeMatch = codeLine.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\(([^)]+)\)\s*:/);
    if (forRangeMatch) {
      const [, v, argsStr] = forRangeMatch;
      const parts = argsStr.split(',').map((p) => transpilePythonExpr(p.trim()));
      const start = parts.length >= 2 ? parts[0] : '0';
      const end = parts.length >= 2 ? parts[1] : parts[0];
      const step = parts.length >= 3 ? parts[2] : '1';
      out.push(`for (let ${v} = ${start}; ${v} < ${end}; ${v} += ${step}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // for item in list:
    const forInMatch = codeLine.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\s*:/);
    if (forInMatch) {
      const [, v, iterable] = forInMatch;
      out.push(`for (const ${v} of ${transpilePythonExpr(iterable)}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // while cond:
    const whileMatch = codeLine.match(/^while\s+(.+)\s*:/);
    if (whileMatch) {
      out.push(`while (${transpilePythonExpr(whileMatch[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // Inline if: `if cond: stmt`
    const inlineIf = codeLine.match(/^if\s+(.+?)\s*:\s*(.+)$/);
    if (inlineIf) {
      out.push(`if (${transpilePythonExpr(inlineIf[1])}) { ${transpilePythonExpr(inlineIf[2])}; }`);
      continue;
    }

    // if / elif / else
    const ifMatch = codeLine.match(/^if\s+(.+)\s*:/);
    if (ifMatch) {
      out.push(`if (${transpilePythonExpr(ifMatch[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    const elifMatch = codeLine.match(/^elif\s+(.+)\s*:/);
    if (elifMatch) {
      out.push(`else if (${transpilePythonExpr(elifMatch[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (codeLine === 'else:') {
      out.push('else {');
      indentStack.push(indent + 1);
      continue;
    }

    // Assignment: x = expr (not ==, !=, <=, >=, +=, -=)
    const assignMatch = codeLine.match(/^([a-zA-Z_]\w*)\s*=\s*([^=].*)$/);
    if (assignMatch) {
      const [, name, rhs] = assignMatch;
      const prefix = indent === 0 && !declaredVars.has(name) ? 'let ' : '';
      if (indent === 0) declaredVars.add(name);
      out.push(`${prefix}${name} = ${transpilePythonExpr(rhs)};`);
      continue;
    }

    out.push(`${transpilePythonExpr(codeLine)};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  // Auto-hook Python `update(dt)` / `draw()` functions if defined
  out.push('if (typeof update === "function" && game) game.onUpdate(update);');
  out.push('if (typeof draw === "function" && game) game.onDraw(draw);');

  return out.join('\n');
}

export function runPython(opts: {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);
  const pyPrint = (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' '));

  const gameAPI = opts.engine
    ? {
        width: opts.engine.width,
        height: opts.engine.height,
        set_background: (c: string) => opts.engine!.setBackground(c),
        spawn_rect: (x: number, y: number, w = 40, h = 40, color = '#58cc02', tag = 'rect') =>
          opts.engine!.spawnRect({ x, y, w, h, color, tag }),
        spawn_circle: (x: number, y: number, r = 16, color = '#ffc800', tag = 'circle') =>
          opts.engine!.spawnCircle({ x, y, r, color, tag }),
        spawn_coin: (x: number, y: number) => opts.engine!.spawnCoin(x, y),
        is_key_down: (k: string) => opts.engine!.isKeyDown(k),
        collides: (a: never, b: never) => opts.engine!.collides(a, b),
        add_score: (n: number) => opts.engine!.addScore(n),
        get_score: () => opts.engine!.getScore(),
        burst_particles: (x: number, y: number, c?: string) => opts.engine!.burstParticles(x, y, c),
        draw_rect: (x: number, y: number, w: number, h: number, c?: string) =>
          opts.engine!.drawRect(x, y, w, h, c),
        draw_circle: (x: number, y: number, r: number, c?: string) =>
          opts.engine!.drawCircle(x, y, r, c),
        draw_text: (t: string, x: number, y: number, c?: string) =>
          opts.engine!.drawText(t, x, y, c),
        on_update: (fn: (dt: number) => void) => opts.engine!.onUpdate(fn),
        onUpdate: (fn: (dt: number) => void) => opts.engine!.onUpdate(fn),
        onDraw: (fn: (ctx: CanvasRenderingContext2D) => void) => opts.engine!.onDraw(fn),
      }
    : null;

  try {
    const js = `{\n${injectLoopGuard(transpilePythonToJs(opts.code))}\n}`;
    const fn = new Function(
      'hero',
      'game',
      'print',
      'len',
      'abs',
      'min',
      'max',
      'int',
      'float',
      'str',
      'math',
      'Vector2',
      js,
    );
    fn(
      hero,
      gameAPI,
      pyPrint,
      (x: { length?: number }) => x?.length ?? 0,
      Math.abs,
      Math.min,
      Math.max,
      (x: unknown) => parseInt(String(x), 10),
      (x: unknown) => parseFloat(String(x)),
      (x: unknown) => String(x),
      Math,
      Vec2,
    );
  } catch (err) {
    return {
      gridActions,
      logs,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return { gridActions, logs };
}
