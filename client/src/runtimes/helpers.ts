import type { GridAction } from '../engine/GridWorldEngine';
import type { ExerciseGoalCheck, RunTelemetry } from '../types';

export function createGridHeroAPI(actions: GridAction[], logs: string[]) {
  const pushMove = (dx: number, dy: number, count = 1) => {
    const n = Math.min(25, Math.max(1, Math.floor(Number(count) || 1)));
    for (let i = 0; i < n; i++) actions.push({ type: 'move', dx, dy });
  };

  return {
    moveRight: (n = 1) => pushMove(1, 0, n),
    move_right: (n = 1) => pushMove(1, 0, n),
    MoveRight: (n = 1) => pushMove(1, 0, n),
    moveLeft: (n = 1) => pushMove(-1, 0, n),
    move_left: (n = 1) => pushMove(-1, 0, n),
    MoveLeft: (n = 1) => pushMove(-1, 0, n),
    moveUp: (n = 1) => pushMove(0, -1, n),
    move_up: (n = 1) => pushMove(0, -1, n),
    MoveUp: (n = 1) => pushMove(0, -1, n),
    moveDown: (n = 1) => pushMove(0, 1, n),
    move_down: (n = 1) => pushMove(0, 1, n),
    MoveDown: (n = 1) => pushMove(0, 1, n),
    jumpRight: () => actions.push({ type: 'jump', dx: 1, dy: 0 }),
    jump_right: () => actions.push({ type: 'jump', dx: 1, dy: 0 }),
    JumpRight: () => actions.push({ type: 'jump', dx: 1, dy: 0 }),
    jumpLeft: () => actions.push({ type: 'jump', dx: -1, dy: 0 }),
    jump_left: () => actions.push({ type: 'jump', dx: -1, dy: 0 }),
    JumpLeft: () => actions.push({ type: 'jump', dx: -1, dy: 0 }),
    jumpUp: () => actions.push({ type: 'jump', dx: 0, dy: -1 }),
    jump_up: () => actions.push({ type: 'jump', dx: 0, dy: -1 }),
    jumpDown: () => actions.push({ type: 'jump', dx: 0, dy: 1 }),
    jump_down: () => actions.push({ type: 'jump', dx: 0, dy: 1 }),
    say: (msg: unknown) => {
      const text = String(msg ?? '');
      actions.push({ type: 'say', text });
      logs.push(`[Hero] ${text}`);
    },
    Say: (msg: unknown) => {
      const text = String(msg ?? '');
      actions.push({ type: 'say', text });
      logs.push(`[Hero] ${text}`);
    },
    paint: (color = '#1cb0f6') => actions.push({ type: 'paint', color: String(color) }),
    Paint: (color = '#1cb0f6') => actions.push({ type: 'paint', color: String(color) }),
  };
}

export class Vec2 {
  public x: number;
  public y: number;
  constructor(x = 0, y = 0) {
    this.x = Number(x) || 0;
    this.y = Number(y) || 0;
  }
  add(other: Vec2) {
    return new Vec2(this.x + other.x, this.y + other.y);
  }
  sub(other: Vec2) {
    return new Vec2(this.x - other.x, this.y - other.y);
  }
  mul(s: number) {
    return new Vec2(this.x * s, this.y * s);
  }
  length() {
    return Math.hypot(this.x, this.y);
  }
  normalized() {
    const len = this.length();
    return len > 0 ? new Vec2(this.x / len, this.y / len) : new Vec2(0, 0);
  }
  static new(x = 0, y = 0) {
    return new Vec2(x, y);
  }
}

export function injectLoopGuard(jsCode: string): string {
  return `let __loopGuard = 0;\n${jsCode.replace(/\b(while|for)\s*\(([^)]*)\)\s*\{/g, '$1 ($2) { if (++__loopGuard > 5000) throw new Error("Infinite loop detected (exceeded 5,000 iterations).");')}`;
}

export function evaluateGoalCheck(
  goal: ExerciseGoalCheck | undefined,
  telemetry: RunTelemetry,
  rawCode: string,
): { passed: boolean; feedback: string } {
  if (telemetry.error) {
    return { passed: false, feedback: `Runtime error: ${telemetry.error}` };
  }
  if (!goal) {
    return { passed: true, feedback: 'Great job! Code executed cleanly.' };
  }

  if (goal.codeMustInclude) {
    for (const token of goal.codeMustInclude) {
      if (!rawCode.toLowerCase().includes(token.toLowerCase())) {
        return {
          passed: false,
          feedback: `Your code should include \`${token}\` to complete this objective.`,
        };
      }
    }
  }

  if (goal.minLogs && telemetry.logs.length < goal.minLogs) {
    return {
      passed: false,
      feedback: `Expected at least ${goal.minLogs} console log output(s), got ${telemetry.logs.length}.`,
    };
  }

  if (goal.logContains) {
    const joined = telemetry.logs.join(' ').toLowerCase();
    if (!joined.includes(goal.logContains.toLowerCase())) {
      return {
        passed: false,
        feedback: `Expected output to contain "${goal.logContains}".`,
      };
    }
  }

  if (telemetry.gridState) {
    const g = telemetry.gridState;
    if (g.hitHazard) {
      return { passed: false, feedback: 'Your hero hit a hazard! Navigate or jump around it.' };
    }
    if (goal.minCoins !== undefined && g.coinsCollected < goal.minCoins) {
      return {
        passed: false,
        feedback: `Collect at least ${goal.minCoins} gem(s) (currently ${g.coinsCollected}/${g.totalCoins}).`,
      };
    }
    if (goal.requireGoalReached && !g.reachedGoal) {
      return {
        passed: false,
        feedback: `Hero ended at (${g.hero.x}, ${g.hero.y}) — guide them all the way to the Goal Portal!`,
      };
    }
    if (goal.maxSteps !== undefined && g.steps > goal.maxSteps) {
      return {
        passed: false,
        feedback: `Solved in ${g.steps} steps, but try to finish within ${goal.maxSteps} steps.`,
      };
    }
  }

  if (telemetry.freeformState) {
    const f = telemetry.freeformState;
    if (goal.minEntities !== undefined && f.entityCount < goal.minEntities) {
      return {
        passed: false,
        feedback: `Spawn at least ${goal.minEntities} 2D game entity/entities (found ${f.entityCount}).`,
      };
    }
    if (goal.minDrawCalls !== undefined && f.drawCalls < goal.minDrawCalls) {
      return {
        passed: false,
        feedback: `Render at least ${goal.minDrawCalls} shape(s) on the 2D canvas (found ${f.drawCalls}).`,
      };
    }
    if (goal.requireUpdateLoop && !f.hasUpdateLoop) {
      return {
        passed: false,
        feedback: 'Add an update/game loop function so your 2D game runs every frame!',
      };
    }
    if (goal.requireMovement && f.movedDistance < 1 && !f.hasUpdateLoop) {
      return {
        passed: false,
        feedback: 'Make your entity move inside the game loop!',
      };
    }
    if (goal.minScore !== undefined && f.score < goal.minScore) {
      return {
        passed: false,
        feedback: `Reach a score of at least ${goal.minScore} (try moving with Arrow/WASD keys or check your scoring logic).`,
      };
    }
  }

  return { passed: true, feedback: 'Objective complete! Awesome game-dev work!' };
}
