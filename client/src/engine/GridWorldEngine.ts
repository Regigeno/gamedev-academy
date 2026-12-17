import type { GridPos, GridWorldConfig } from '../types';

export interface GridAction {
  type: 'move' | 'say' | 'paint' | 'jump';
  dx?: number;
  dy?: number;
  text?: string;
  color?: string;
}

export interface GridSnapshot {
  hero: GridPos;
  facing: 'right' | 'left' | 'up' | 'down';
  coinsRemaining: GridPos[];
  coinsCollected: number;
  totalCoins: number;
  paintedTiles: Record<string, string>;
  speech: string | null;
  saidMessages: string[];
  reachedGoal: boolean;
  hitHazard: boolean;
  steps: number;
  stepIndex: number;
  totalSteps: number;
  statusMessage: string;
}

const THEMES = {
  dungeon: { bg: '#0f172a', tileA: '#172336', tileB: '#1b2940', wall: '#334155', grid: '#24354d' },
  forest: { bg: '#0d1f17', tileA: '#132d21', tileB: '#173527', wall: '#2f523b', grid: '#1f4230' },
  cyber: { bg: '#100c22', tileA: '#191435', tileB: '#201944', wall: '#3b2b6e', grid: '#2a2159' },
  space: { bg: '#070b14', tileA: '#0f172a', tileB: '#131d33', wall: '#312e81', grid: '#1e293b' },
};

export class GridWorldEngine {
  private config: GridWorldConfig;
  private snapshots: GridSnapshot[] = [];
  private currentIndex = 0;

  constructor(config: GridWorldConfig) {
    this.config = config;
    this.reset();
  }

  public getConfig(): GridWorldConfig {
    return this.config;
  }

  public reset(): GridSnapshot {
    const initial: GridSnapshot = {
      hero: { ...this.config.start },
      facing: 'right',
      coinsRemaining: (this.config.coins ?? []).map((c) => ({ ...c })),
      coinsCollected: 0,
      totalCoins: (this.config.coins ?? []).length,
      paintedTiles: {},
      speech: null,
      saidMessages: [],
      reachedGoal: this.isGoal(this.config.start),
      hitHazard: false,
      steps: 0,
      stepIndex: 0,
      totalSteps: 0,
      statusMessage: 'Ready to run your code!',
    };
    this.snapshots = [initial];
    this.currentIndex = 0;
    return initial;
  }

  private keyOf(p: GridPos): string {
    return `${p.x},${p.y}`;
  }

  private isWall(p: GridPos): boolean {
    return (this.config.walls ?? []).some((w) => w.x === p.x && w.y === p.y);
  }

  private isHazard(p: GridPos): boolean {
    return (this.config.hazards ?? []).some((h) => h.x === p.x && h.y === p.y);
  }

  private isGoal(p: GridPos): boolean {
    return Boolean(this.config.goal && this.config.goal.x === p.x && this.config.goal.y === p.y);
  }

  public simulateActions(actions: GridAction[]): GridSnapshot[] {
    const base = this.reset();
    const timeline: GridSnapshot[] = [base];
    let state: GridSnapshot = {
      ...base,
      hero: { ...base.hero },
      coinsRemaining: base.coinsRemaining.map((c) => ({ ...c })),
      paintedTiles: {},
      saidMessages: [],
    };

    const capped = actions.slice(0, 120);

    for (let i = 0; i < capped.length; i++) {
      const act = capped[i];
      if (state.hitHazard) break;

      const next: GridSnapshot = {
        ...state,
        hero: { ...state.hero },
        coinsRemaining: state.coinsRemaining.map((c) => ({ ...c })),
        paintedTiles: { ...state.paintedTiles },
        saidMessages: [...state.saidMessages],
        stepIndex: i + 1,
        totalSteps: capped.length,
      };

      if (act.type === 'move' || act.type === 'jump') {
        const mult = act.type === 'jump' ? 2 : 1;
        const dx = (act.dx ?? 0) * mult;
        const dy = (act.dy ?? 0) * mult;
        if (dx > 0) next.facing = 'right';
        else if (dx < 0) next.facing = 'left';
        else if (dy > 0) next.facing = 'down';
        else if (dy < 0) next.facing = 'up';

        const target: GridPos = { x: next.hero.x + dx, y: next.hero.y + dy };
        const inBounds =
          target.x >= 0 &&
          target.x < this.config.cols &&
          target.y >= 0 &&
          target.y < this.config.rows;

        if (!inBounds || this.isWall(target)) {
          next.statusMessage = `Bumped into a wall at (${target.x}, ${target.y})!`;
          next.steps += 1;
        } else {
          next.hero = target;
          next.steps += 1;
          next.statusMessage =
            act.type === 'jump'
              ? `Jumped to (${target.x}, ${target.y})`
              : `Moved to (${target.x}, ${target.y})`;

          const coinIdx = next.coinsRemaining.findIndex(
            (c) => c.x === target.x && c.y === target.y,
          );
          if (coinIdx >= 0) {
            next.coinsRemaining.splice(coinIdx, 1);
            next.coinsCollected += 1;
            next.statusMessage = `Collected a gem! (${next.coinsCollected}/${next.totalCoins})`;
          }

          if (this.isHazard(target)) {
            next.hitHazard = true;
            next.statusMessage = `Ouch! Hit a hazard at (${target.x}, ${target.y}).`;
          } else if (this.isGoal(target)) {
            next.reachedGoal = true;
            next.statusMessage = 'Reached the Goal Portal!';
          }
        }
      } else if (act.type === 'say') {
        const msg = act.text ?? '';
        next.speech = msg;
        next.saidMessages.push(msg);
        next.statusMessage = `Hero says: "${msg}"`;
      } else if (act.type === 'paint') {
        next.paintedTiles[this.keyOf(next.hero)] = act.color || '#1cb0f6';
        next.statusMessage = `Painted tile (${next.hero.x}, ${next.hero.y})`;
      }

      timeline.push(next);
      state = next;
    }

    this.snapshots = timeline;
    this.currentIndex = timeline.length - 1;
    return timeline;
  }

  public getSnapshots(): GridSnapshot[] {
    return this.snapshots;
  }

  public getFinalSnapshot(): GridSnapshot {
    return this.snapshots[this.snapshots.length - 1];
  }

  public setStepIndex(idx: number): GridSnapshot {
    this.currentIndex = Math.max(0, Math.min(this.snapshots.length - 1, idx));
    return this.snapshots[this.currentIndex];
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number, snapshot: GridSnapshot): void {
    const theme = THEMES[this.config.theme ?? 'cyber'];
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    const padX = 28;
    const padY = 28;
    const tileSize = Math.floor(
      Math.min((width - padX * 2) / this.config.cols, (height - padY * 2) / this.config.rows),
    );
    const boardW = tileSize * this.config.cols;
    const boardH = tileSize * this.config.rows;
    const offsetX = Math.floor((width - boardW) / 2);
    const offsetY = Math.floor((height - boardH) / 2);

    // Coordinate labels
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    for (let x = 0; x < this.config.cols; x++) {
      ctx.fillText(String(x), offsetX + x * tileSize + tileSize / 2, offsetY - 8);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y < this.config.rows; y++) {
      ctx.fillText(String(y), offsetX - 8, offsetY + y * tileSize + tileSize / 2 + 4);
    }

    // Draw grid tiles
    for (let y = 0; y < this.config.rows; y++) {
      for (let x = 0; x < this.config.cols; x++) {
        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;
        const paint = snapshot.paintedTiles[`${x},${y}`];
        ctx.fillStyle = paint ?? ((x + y) % 2 === 0 ? theme.tileA : theme.tileB);
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);
      }
    }

    // Draw walls
    for (const w of this.config.walls ?? []) {
      const px = offsetX + w.x * tileSize;
      const py = offsetY + w.y * tileSize;
      ctx.fillStyle = theme.wall;
      ctx.beginPath();
      ctx.roundRect(px + 3, py + 3, tileSize - 6, tileSize - 6, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(px + 6, py + 6, tileSize - 12, 6);
    }

    // Draw hazards (spikes)
    for (const h of this.config.hazards ?? []) {
      const cx = offsetX + h.x * tileSize + tileSize / 2;
      const cy = offsetY + h.y * tileSize + tileSize / 2;
      const r = tileSize * 0.3;
      ctx.fillStyle = '#ff4b4b';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.lineTo(cx - r, cy + r);
      ctx.closePath();
      ctx.fill();
    }

    // Draw goal portal
    if (this.config.goal) {
      const cx = offsetX + this.config.goal.x * tileSize + tileSize / 2;
      const cy = offsetY + this.config.goal.y * tileSize + tileSize / 2;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, tileSize * 0.4);
      grad.addColorStop(0, '#58cc02');
      grad.addColorStop(0.6, '#1cb0f6');
      grad.addColorStop(1, 'rgba(28, 176, 246, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw coins/gems
    for (const c of snapshot.coinsRemaining) {
      const cx = offsetX + c.x * tileSize + tileSize / 2;
      const cy = offsetY + c.y * tileSize + tileSize / 2;
      const r = tileSize * 0.24;
      ctx.fillStyle = '#ffc800';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath();
      ctx.arc(cx - r * 0.2, cy - r * 0.2, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Hero Sprite
    const hx = offsetX + snapshot.hero.x * tileSize + tileSize / 2;
    const hy = offsetY + snapshot.hero.y * tileSize + tileSize / 2;
    const hr = tileSize * 0.34;
    ctx.fillStyle = snapshot.hitHazard ? '#ff4b4b' : '#58cc02';
    ctx.beginPath();
    ctx.roundRect(hx - hr, hy - hr, hr * 2, hr * 2, 10);
    ctx.fill();

    // Eyes facing direction
    const eyeShiftX = snapshot.facing === 'right' ? 3 : snapshot.facing === 'left' ? -3 : 0;
    const eyeShiftY = snapshot.facing === 'down' ? 3 : snapshot.facing === 'up' ? -3 : 0;
    ctx.fillStyle = '#0d151a';
    ctx.beginPath();
    ctx.arc(hx - hr * 0.32 + eyeShiftX, hy - hr * 0.15 + eyeShiftY, 3.2, 0, Math.PI * 2);
    ctx.arc(hx + hr * 0.32 + eyeShiftX, hy - hr * 0.15 + eyeShiftY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Speech bubble
    if (snapshot.speech) {
      const text = snapshot.speech.slice(0, 28);
      ctx.font = '700 12px Nunito, sans-serif';
      const tw = ctx.measureText(text).width + 18;
      const bx = Math.max(8, Math.min(width - tw - 8, hx - tw / 2));
      const by = Math.max(8, hy - hr - 34);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(text, bx + tw / 2, by + 16);
    }
  }
}
