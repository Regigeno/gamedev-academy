export interface Entity2D {
  id: string;
  shape: 'rect' | 'circle' | 'star';
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  vx: number;
  vy: number;
  gravity: number;
  color: string;
  anchored: boolean;
  label?: string;
  rotation?: number;
  speech?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface FreeformTelemetry {
  entityCount: number;
  score: number;
  drawCalls: number;
  updateCalls: number;
  movedDistance: number;
  collisions: number;
  hasUpdateLoop: boolean;
  hasInputHandling: boolean;
  entities: Array<{
    id: string;
    tag: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    color: string;
  }>;
}

export class FreeformCanvasEngine {
  public readonly width = 600;
  public readonly height = 400;

  private entities: Entity2D[] = [];
  private particles: Particle[] = [];
  private keysDown = new Set<string>();
  private updateCallbacks: Array<(dt: number) => void> = [];
  private drawCallbacks: Array<(ctx: CanvasRenderingContext2D) => void> = [];
  private customDraws: Array<(ctx: CanvasRenderingContext2D) => void> = [];

  private score = 0;
  private bgColor = '#0b1220';
  private showGrid = true;
  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;
  private drawCalls = 0;
  private updateCalls = 0;
  private collisions = 0;
  private movedDistance = 0;
  private hasInputCheck = false;
  private entityCounter = 0;
  private onTelemetry?: (t: FreeformTelemetry) => void;
  private onLog?: (msg: string) => void;
  private onError?: (err: string) => void;

  constructor(opts?: {
    onTelemetry?: (t: FreeformTelemetry) => void;
    onLog?: (msg: string) => void;
    onError?: (err: string) => void;
  }) {
    this.onTelemetry = opts?.onTelemetry;
    this.onLog = opts?.onLog;
    this.onError = opts?.onError;
  }

  public reset(): void {
    this.stop();
    this.entities = [];
    this.particles = [];
    this.updateCallbacks = [];
    this.drawCallbacks = [];
    this.customDraws = [];
    this.score = 0;
    this.bgColor = '#0b1220';
    this.drawCalls = 0;
    this.updateCalls = 0;
    this.collisions = 0;
    this.movedDistance = 0;
    this.hasInputCheck = false;
    this.entityCounter = 0;
  }

  public setKeyDown(key: string, down: boolean): void {
    const normalized = key.length === 1 ? key.toLowerCase() : key;
    if (down) {
      this.keysDown.add(key);
      this.keysDown.add(normalized);
    } else {
      this.keysDown.delete(key);
      this.keysDown.delete(normalized);
    }
  }

  public isKeyDown(key: string): boolean {
    this.hasInputCheck = true;
    const map: Record<string, string[]> = {
      ui_right: ['ArrowRight', 'd', 'D'],
      ui_left: ['ArrowLeft', 'a', 'A'],
      ui_up: ['ArrowUp', 'w', 'W'],
      ui_down: ['ArrowDown', 's', 'S'],
      ui_accept: [' ', 'Space', 'Enter'],
      right: ['ArrowRight', 'd', 'D'],
      left: ['ArrowLeft', 'a', 'A'],
      up: ['ArrowUp', 'w', 'W'],
      down: ['ArrowDown', 's', 'S'],
      space: [' ', 'Space'],
    };
    const aliases = map[key] ?? [key, key.toLowerCase()];
    return aliases.some((k) => this.keysDown.has(k));
  }

  public setBackground(color: string, grid = true): void {
    this.bgColor = color;
    this.showGrid = grid;
  }

  public spawnRect(opts: Partial<Entity2D> = {}): Entity2D {
    const entity: Entity2D = {
      id: opts.id ?? `ent_${++this.entityCounter}`,
      shape: 'rect',
      tag: opts.tag ?? 'rect',
      x: opts.x ?? 100,
      y: opts.y ?? 100,
      w: opts.w ?? 40,
      h: opts.h ?? 40,
      r: 0,
      vx: opts.vx ?? 0,
      vy: opts.vy ?? 0,
      gravity: opts.gravity ?? 0,
      color: opts.color ?? '#58cc02',
      anchored: opts.anchored ?? true,
      label: opts.label,
      rotation: opts.rotation ?? 0,
    };
    this.entities.push(entity);
    this.drawCalls += 1;
    return entity;
  }

  public spawnCircle(opts: Partial<Entity2D> = {}): Entity2D {
    const r = opts.r ?? 16;
    const entity: Entity2D = {
      id: opts.id ?? `ent_${++this.entityCounter}`,
      shape: 'circle',
      tag: opts.tag ?? 'circle',
      x: opts.x ?? 200,
      y: opts.y ?? 200,
      w: r * 2,
      h: r * 2,
      r,
      vx: opts.vx ?? 0,
      vy: opts.vy ?? 0,
      gravity: opts.gravity ?? 0,
      color: opts.color ?? '#ffc800',
      anchored: opts.anchored ?? true,
      label: opts.label,
    };
    this.entities.push(entity);
    this.drawCalls += 1;
    return entity;
  }

  public spawnCoin(x: number, y: number): Entity2D {
    return this.spawnCircle({
      x,
      y,
      r: 12,
      color: '#ffc800',
      tag: 'coin',
      anchored: true,
    });
  }

  public getEntities(tag?: string): Entity2D[] {
    return tag ? this.entities.filter((e) => e.tag === tag) : this.entities;
  }

  public removeEntity(entity: Entity2D): void {
    this.entities = this.entities.filter((e) => e.id !== entity.id);
  }

  public collides(a: Entity2D, b: Entity2D): boolean {
    const ax1 = a.shape === 'circle' ? a.x - a.r : a.x;
    const ay1 = a.shape === 'circle' ? a.y - a.r : a.y;
    const ax2 = a.shape === 'circle' ? a.x + a.r : a.x + a.w;
    const ay2 = a.shape === 'circle' ? a.y + a.r : a.y + a.h;

    const bx1 = b.shape === 'circle' ? b.x - b.r : b.x;
    const by1 = b.shape === 'circle' ? b.y - b.r : b.y;
    const bx2 = b.shape === 'circle' ? b.x + b.r : b.x + b.w;
    const by2 = b.shape === 'circle' ? b.y + b.r : b.y + b.h;

    const hit = ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
    if (hit) this.collisions += 1;
    return hit;
  }

  public addScore(amount: number): void {
    this.score += amount;
  }

  public getScore(): number {
    return this.score;
  }

  public burstParticles(x: number, y: number, color = '#ffc800', count = 12): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 50 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  }

  public drawRect(x: number, y: number, w: number, h: number, color = '#1cb0f6'): void {
    this.drawCalls += 1;
    this.customDraws.push((ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
    });
  }

  public drawCircle(x: number, y: number, r: number, color = '#ffc800'): void {
    this.drawCalls += 1;
    this.customDraws.push((ctx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  public drawText(text: string, x: number, y: number, color = '#ffffff', size = 16): void {
    this.drawCalls += 1;
    this.customDraws.push((ctx) => {
      ctx.fillStyle = color;
      ctx.font = `700 ${size}px Nunito, sans-serif`;
      ctx.fillText(String(text), x, y);
    });
  }

  public onUpdate(fn: (dt: number) => void): void {
    this.updateCallbacks.push(fn);
  }

  public onDraw(fn: (ctx: CanvasRenderingContext2D) => void): void {
    this.drawCallbacks.push(fn);
  }

  public log(msg: string): void {
    this.onLog?.(msg);
  }

  public getTelemetry(): FreeformTelemetry {
    return {
      entityCount: this.entities.length,
      score: this.score,
      drawCalls: this.drawCalls,
      updateCalls: this.updateCalls,
      movedDistance: Math.round(this.movedDistance),
      collisions: this.collisions,
      hasUpdateLoop: this.updateCallbacks.length > 0,
      hasInputHandling: this.hasInputCheck,
      entities: this.entities.map((e) => ({
        id: e.id,
        tag: e.tag,
        x: Math.round(e.x),
        y: Math.round(e.y),
        vx: Math.round(e.vx),
        vy: Math.round(e.vy),
        w: Math.round(e.w),
        h: Math.round(e.h),
        color: e.color,
      })),
    };
  }

  public step(dt: number, ctx?: CanvasRenderingContext2D): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const prevPositions = this.entities.map((e) => ({ id: e.id, x: e.x, y: e.y }));

    try {
      for (const cb of this.updateCallbacks) {
        cb(safeDt);
        this.updateCalls += 1;
      }
    } catch (err) {
      this.onError?.(err instanceof Error ? err.message : String(err));
      this.stop();
      return;
    }

    // Apply automatic physics for unanchored entities
    for (const ent of this.entities) {
      if (!ent.anchored) {
        ent.vy += ent.gravity * safeDt;
        ent.x += ent.vx * safeDt;
        ent.y += ent.vy * safeDt;
        if (ent.y + ent.h > this.height) {
          ent.y = this.height - ent.h;
          ent.vy = 0;
        }
      }
      const prev = prevPositions.find((p) => p.id === ent.id);
      if (prev) {
        this.movedDistance += Math.hypot(ent.x - prev.x, ent.y - prev.y);
      }
    }

    // Update particles
    for (const p of this.particles) {
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.life -= safeDt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (ctx) {
      this.render(ctx);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.showGrid) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= this.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = 0; y <= this.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
    }

    // Static custom draws
    for (const fn of this.customDraws) {
      fn(ctx);
    }

    // Dynamic draw callbacks
    try {
      for (const cb of this.drawCallbacks) {
        cb(ctx);
      }
    } catch (err) {
      this.onError?.(err instanceof Error ? err.message : String(err));
      this.stop();
    }

    // Draw entities
    for (const ent of this.entities) {
      ctx.save();
      ctx.fillStyle = ent.color;
      if (ent.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(ent.x, ent.y, ent.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(ent.x, ent.y, ent.w, ent.h, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (ent.label) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ent.label, ent.shape === 'circle' ? ent.x : ent.x + ent.w / 2, ent.y - 6);
      }
      if (ent.speech) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px Nunito, sans-serif';
        const tw = ctx.measureText(ent.speech).width + 14;
        const sx = ent.x - tw / 2;
        const sy = ent.y - 30;
        ctx.beginPath();
        ctx.roundRect(sx, sy, tw, 20, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(ent.speech, sx + tw / 2, sy + 14);
      }
      ctx.restore();
    }

    // Draw particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // HUD Score overlay
    ctx.fillStyle = 'rgba(13, 21, 26, 0.72)';
    ctx.beginPath();
    ctx.roundRect(12, 10, 122, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffc800';
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${this.score}`, 22, 29);
  }

  public start(ctx: CanvasRenderingContext2D): void {
    this.stop();
    this.running = true;
    this.lastTime = performance.now();
    let telemetryTick = 0;

    // Run 3 warm-up frames immediately so telemetry reflects instant motion/loops
    for (let i = 0; i < 3; i++) {
      this.step(1 / 60, ctx);
    }
    this.onTelemetry?.(this.getTelemetry());

    const loop = (now: number) => {
      if (!this.running) return;
      const dt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      this.step(dt, ctx);
      telemetryTick += 1;
      if (telemetryTick % 12 === 0) {
        this.onTelemetry?.(this.getTelemetry());
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
