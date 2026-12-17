import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import type { GodotSceneNode } from '../types';
import { createGridHeroAPI, injectLoopGuard, Vec2 } from './helpers';

function transpileGdExpr(expr: string): string {
  let s = expr;
  s = s.replace(/\bVector2\s*\(/g, 'new Vector2(');
  s = s.replace(/\band\b/g, '&&');
  s = s.replace(/\bor\b/g, '||');
  s = s.replace(/\bnot\s+/g, '!');
  // Handle `velocity = dir * speed` or `position += velocity * delta`
  s = s.replace(/([a-zA-Z_]\w*)\s*\*\s*([a-zA-Z_0-9.]+)/g, '__mul($1, $2)');
  return s;
}

export function transpileGDScriptToJs(source: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const indentStack: number[] = [0];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('extends ')) continue;
    const codeLine = trimmed.replace(/\s+#[^"'`]*$/, '');
    const indent = raw.search(/\S/);

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    // func _ready(): or func _physics_process(delta):
    const funcMatch = codeLine.match(/^func\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)(?:\s*->\s*\w+)?\s*:/);
    if (funcMatch) {
      const [, name, params] = funcMatch;
      const clean = params
        .split(',')
        .map((p) => p.trim().split(':')[0].trim())
        .filter(Boolean)
        .join(', ');
      out.push(`function ${name}(${clean}) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // @export var speed: float = 220.0  or  var x = 10  or  const MAX = 5
    const varMatch = codeLine.match(
      /^(?:@export\s+)?(var|const)\s+([a-zA-Z_]\w*)(?:\s*:\s*[a-zA-Z_]\w*)?\s*=\s*(.+)$/,
    );
    if (varMatch) {
      const [, kw, name, rhs] = varMatch;
      out.push(`${kw === 'const' ? 'const' : 'let'} ${name} = ${transpileGdExpr(rhs)};`);
      continue;
    }

    const forRange = codeLine.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\(([^)]+)\)\s*:/);
    if (forRange) {
      const [, v, arg] = forRange;
      out.push(`for (let ${v} = 0; ${v} < ${arg}; ${v}++) {`);
      indentStack.push(indent + 1);
      continue;
    }

    const ifMatch = codeLine.match(/^if\s+(.+)\s*:/);
    if (ifMatch) {
      out.push(`if (${transpileGdExpr(ifMatch[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    const elifMatch = codeLine.match(/^elif\s+(.+)\s*:/);
    if (elifMatch) {
      out.push(`else if (${transpileGdExpr(elifMatch[1])}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (codeLine === 'else:') {
      out.push('else {');
      indentStack.push(indent + 1);
      continue;
    }

    out.push(`${transpileGdExpr(codeLine)};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  out.push('if (typeof _ready === "function") _ready();');
  out.push('if (typeof _process === "function" && __hook) __hook(_process);');
  out.push('if (typeof _physics_process === "function" && __hook) __hook(_physics_process);');

  return out.join('\n');
}

export function runGDScript(opts: {
  code: string;
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
  onSceneUpdate?: (nodes: GodotSceneNode[]) => void;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];
  const hero = createGridHeroAPI(gridActions, logs);
  const print = (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' '));

  const playerEntity = opts.engine
    ? opts.engine.spawnRect({
        x: 120,
        y: 180,
        w: 38,
        h: 38,
        color: '#478cbf',
        tag: 'player',
        label: 'Player',
        anchored: true,
      })
    : null;

  const coinNodes: GodotSceneNode[] = [];
  const position = new Vec2(playerEntity?.x ?? 120, playerEntity?.y ?? 180);
  const velocity = new Vec2(0, 0);

  const syncScene = () => {
    opts.onSceneUpdate?.([
      {
        id: 'main-node',
        name: 'Main',
        nodeType: 'Node2D',
        children: [
          {
            id: 'player-node',
            name: 'Player',
            nodeType: 'CharacterBody2D',
            x: Math.round(position.x),
            y: Math.round(position.y),
            vx: Math.round(velocity.x),
            vy: Math.round(velocity.y),
            color: playerEntity?.color ?? '#478cbf',
            scriptAttached: true,
            children: [
              { id: 'sprite-node', name: 'Sprite2D', nodeType: 'Sprite2D' },
              { id: 'col-node', name: 'CollisionShape2D', nodeType: 'CollisionShape2D' },
            ],
          },
          ...coinNodes,
        ],
      },
    ]);
  };

  const spawn_coin = (x: number, y: number) => {
    if (!opts.engine) return;
    const c = opts.engine.spawnCoin(x, y);
    coinNodes.push({
      id: c.id,
      name: `Coin${coinNodes.length + 1}`,
      nodeType: 'Area2D',
      x,
      y,
      color: '#ffc800',
    });
    syncScene();
    return c;
  };

  const move_and_slide = () => {
    if (!opts.engine || !playerEntity) return;
    const dt = 1 / 60;
    position.x = Math.max(0, Math.min(opts.engine.width - playerEntity.w, position.x + velocity.x * dt));
    position.y = Math.max(0, Math.min(opts.engine.height - playerEntity.h, position.y + velocity.y * dt));
    playerEntity.x = position.x;
    playerEntity.y = position.y;
    playerEntity.vx = velocity.x;
    playerEntity.vy = velocity.y;

    // Auto-collect coins on touch
    for (const coin of [...opts.engine.getEntities('coin')]) {
      if (opts.engine.collides(playerEntity, coin)) {
        opts.engine.removeEntity(coin);
        opts.engine.addScore(10);
        opts.engine.burstParticles(coin.x, coin.y, '#ffc800');
      }
    }
  };

  const Input = {
    is_action_pressed: (action: string) => opts.engine?.isKeyDown(action) ?? false,
    is_key_pressed: (key: string) => opts.engine?.isKeyDown(key) ?? false,
  };

  const __mul = (a: unknown, b: unknown) => {
    if (a instanceof Vec2 && typeof b === 'number') return a.mul(b);
    if (typeof a === 'number' && b instanceof Vec2) return b.mul(a);
    return Number(a) * Number(b);
  };

  const __hook = (cb: (delta: number) => void) => {
    opts.engine?.onUpdate((dt) => {
      cb(dt);
      if (playerEntity) {
        playerEntity.x = position.x;
        playerEntity.y = position.y;
      }
    });
  };

  try {
    const js = injectLoopGuard(transpileGDScriptToJs(opts.code));
    // Expose `position` and `velocity` as mutable bindings inside the script
    const wrapped = `let position = __pos; let velocity = __vel;\n${js}`;
    const fn = new Function(
      'hero',
      '__pos',
      '__vel',
      'Vector2',
      'Input',
      'move_and_slide',
      'spawn_coin',
      'print',
      '__mul',
      '__hook',
      'add_score',
      wrapped,
    );
    fn(
      hero,
      position,
      velocity,
      Vec2,
      Input,
      move_and_slide,
      spawn_coin,
      print,
      __mul,
      __hook,
      (n: number) => opts.engine?.addScore(n),
    );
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
