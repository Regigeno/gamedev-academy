import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import type { ScratchBlock } from '../types';

export function runScratchBlocks(opts: {
  blocks: ScratchBlock[];
  mode: 'grid' | 'freeform';
  engine?: FreeformCanvasEngine;
}) {
  const logs: string[] = [];
  const gridActions: GridAction[] = [];

  if (opts.mode === 'grid') {
    const execGridBlocks = (list: ScratchBlock[], depth = 0) => {
      if (depth > 8) return;
      for (const block of list) {
        switch (block.type) {
          case 'when_flag_clicked':
            if (block.children) execGridBlocks(block.children, depth + 1);
            break;
          case 'move_right': {
            const steps = Math.max(1, Number(block.params?.steps ?? 1));
            for (let i = 0; i < steps; i++) gridActions.push({ type: 'move', dx: 1, dy: 0 });
            break;
          }
          case 'move_left': {
            const steps = Math.max(1, Number(block.params?.steps ?? 1));
            for (let i = 0; i < steps; i++) gridActions.push({ type: 'move', dx: -1, dy: 0 });
            break;
          }
          case 'move_up': {
            const steps = Math.max(1, Number(block.params?.steps ?? 1));
            for (let i = 0; i < steps; i++) gridActions.push({ type: 'move', dx: 0, dy: -1 });
            break;
          }
          case 'move_down': {
            const steps = Math.max(1, Number(block.params?.steps ?? 1));
            for (let i = 0; i < steps; i++) gridActions.push({ type: 'move', dx: 0, dy: 1 });
            break;
          }
          case 'jump': {
            gridActions.push({ type: 'jump', dx: 1, dy: 0 });
            break;
          }
          case 'say': {
            const text = String(block.params?.text ?? 'Hello!');
            gridActions.push({ type: 'say', text });
            logs.push(`[Sprite] ${text}`);
            break;
          }
          case 'set_color': {
            gridActions.push({ type: 'paint', color: String(block.params?.color ?? '#1cb0f6') });
            break;
          }
          case 'repeat': {
            const times = Math.min(20, Math.max(1, Number(block.params?.times ?? 2)));
            for (let i = 0; i < times; i++) {
              if (block.children) execGridBlocks(block.children, depth + 1);
            }
            break;
          }
          default:
            break;
        }
      }
    };

    execGridBlocks(opts.blocks);
    return { gridActions, logs };
  }

  // Freeform 2D Scratch Stage
  const engine = opts.engine;
  if (!engine) return { gridActions, logs };

  const sprite = engine.spawnRect({
    x: 270,
    y: 180,
    w: 44,
    h: 44,
    color: '#ff9600',
    tag: 'sprite',
    label: 'Scratch Cat',
    anchored: true,
  });
  let angleDeg = 0;
  const foreverBlocks: ScratchBlock[] = [];

  const runBlockOnce = (block: ScratchBlock) => {
    switch (block.type) {
      case 'when_flag_clicked':
        block.children?.forEach(runBlockOnce);
        break;
      case 'move_steps': {
        const steps = Number(block.params?.steps ?? 10);
        const rad = (angleDeg * Math.PI) / 180;
        sprite.x = Math.max(0, Math.min(engine.width - sprite.w, sprite.x + Math.cos(rad) * steps));
        sprite.y = Math.max(0, Math.min(engine.height - sprite.h, sprite.y + Math.sin(rad) * steps));
        break;
      }
      case 'move_right':
        sprite.x = Math.min(engine.width - sprite.w, sprite.x + Number(block.params?.steps ?? 10) * 6);
        break;
      case 'move_left':
        sprite.x = Math.max(0, sprite.x - Number(block.params?.steps ?? 10) * 6);
        break;
      case 'move_up':
        sprite.y = Math.max(0, sprite.y - Number(block.params?.steps ?? 10) * 6);
        break;
      case 'move_down':
        sprite.y = Math.min(engine.height - sprite.h, sprite.y + Number(block.params?.steps ?? 10) * 6);
        break;
      case 'change_x':
        sprite.x = Math.max(0, Math.min(engine.width - sprite.w, sprite.x + Number(block.params?.dx ?? 5)));
        break;
      case 'change_y':
        sprite.y = Math.max(0, Math.min(engine.height - sprite.h, sprite.y + Number(block.params?.dy ?? 5)));
        break;
      case 'go_to_xy':
        sprite.x = Number(block.params?.x ?? 280);
        sprite.y = Number(block.params?.y ?? 180);
        break;
      case 'turn_right':
        angleDeg += Number(block.params?.degrees ?? 15);
        break;
      case 'turn_left':
        angleDeg -= Number(block.params?.degrees ?? 15);
        break;
      case 'say': {
        const text = String(block.params?.text ?? 'Meow!');
        sprite.speech = text;
        logs.push(`[Sprite] ${text}`);
        break;
      }
      case 'set_color':
        sprite.color = String(block.params?.color ?? '#ce82ff');
        break;
      case 'spawn_coin':
        engine.spawnCoin(
          Number(block.params?.x ?? 120 + Math.random() * 360),
          Number(block.params?.y ?? 80 + Math.random() * 240),
        );
        break;
      case 'change_score':
        engine.addScore(Number(block.params?.amount ?? 10));
        break;
      case 'repeat': {
        const times = Math.min(30, Math.max(1, Number(block.params?.times ?? 4)));
        for (let i = 0; i < times; i++) {
          block.children?.forEach(runBlockOnce);
        }
        break;
      }
      case 'forever':
        foreverBlocks.push(...(block.children ?? []));
        break;
      case 'if_key_pressed': {
        const key = String(block.params?.key ?? 'ArrowRight');
        if (engine.isKeyDown(key)) {
          block.children?.forEach(runBlockOnce);
        }
        break;
      }
      default:
        break;
    }

    // Auto-collect any coins Sprite touches
    for (const coin of [...engine.getEntities('coin')]) {
      if (engine.collides(sprite, coin)) {
        engine.removeEntity(coin);
        engine.addScore(10);
        engine.burstParticles(coin.x, coin.y, '#ffc800');
      }
    }
  };

  opts.blocks.forEach(runBlockOnce);

  if (foreverBlocks.length > 0) {
    engine.onUpdate(() => {
      foreverBlocks.forEach(runBlockOnce);
    });
  }

  return { gridActions, logs };
}
