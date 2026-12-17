export type LanguageId =
  | 'python'
  | 'javascript'
  | 'html5'
  | 'csharp'
  | 'lua'
  | 'scratch'
  | 'luau'
  | 'gdscript';

export type DifficultyTier = 'beginner' | 'intermediate' | 'advanced';

export type CanvasMode = 'grid' | 'freeform';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatarColor: string;
  avatarIcon: string;
  bio: string;
  xp: number;
  weeklyXp: number;
  level: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  hearts: number;
  maxHearts: number;
  heartsUpdatedAt: string;
  gems: number;
  activeLanguage: LanguageId | string;
  league: string;
  createdAt: string;
}

export interface LessonCompletion {
  id: string;
  userId: string;
  languageId: string;
  unitId: string;
  lessonId: string;
  stars: number;
  bestScore: number;
  xpEarned: number;
  attempts: number;
  completedAt: string;
}

export interface DailyQuest {
  id: string;
  dateKey: string;
  questType: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardXp: number;
  rewardGems: number;
  claimed: boolean;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export interface UserBadge {
  id: string;
  badgeId: string;
  unlockedAt: string;
}

export interface StreakLog {
  id: string;
  dateKey: string;
  xpEarned: number;
  lessonsDone: number;
}

export interface SavedProject {
  id: string;
  userId: string;
  title: string;
  description: string;
  languageId: LanguageId;
  canvasMode: CanvasMode;
  code: string;
  blocksJson?: string | null;
  sceneJson?: string | null;
  isPublic: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  user?: {
    username: string;
    displayName: string;
    avatarColor: string;
    avatarIcon: string;
  };
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarIcon: string;
  xp: number;
  weeklyXp: number;
  level: number;
  streak: number;
  league: string;
  activeLanguage: string;
  isCurrentUser: boolean;
}

export interface GridPos {
  x: number;
  y: number;
}

export interface GridWorldConfig {
  cols: number;
  rows: number;
  start: GridPos;
  goal?: GridPos;
  walls?: GridPos[];
  coins?: GridPos[];
  hazards?: GridPos[];
  theme?: 'dungeon' | 'forest' | 'cyber' | 'space';
}

export interface ScratchBlock {
  id: string;
  type:
    | 'when_flag_clicked'
    | 'move_right'
    | 'move_left'
    | 'move_up'
    | 'move_down'
    | 'move_steps'
    | 'turn_right'
    | 'turn_left'
    | 'go_to_xy'
    | 'change_x'
    | 'change_y'
    | 'say'
    | 'set_color'
    | 'repeat'
    | 'forever'
    | 'if_key_pressed'
    | 'change_score'
    | 'spawn_coin'
    | 'jump';
  category: 'events' | 'motion' | 'looks' | 'control' | 'sensing' | 'variables';
  label: string;
  params?: Record<string, string | number>;
  children?: ScratchBlock[];
}

export interface LuauSceneNode {
  id: string;
  name: string;
  className: 'Workspace' | 'Part' | 'Script' | 'Folder' | 'Coin' | 'Player';
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  color?: string;
  anchored?: boolean;
  canCollide?: boolean;
  transparency?: number;
  children?: LuauSceneNode[];
}

export interface GodotSceneNode {
  id: string;
  name: string;
  nodeType: 'Node2D' | 'CharacterBody2D' | 'Sprite2D' | 'CollisionShape2D' | 'Area2D' | 'Camera2D';
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  color?: string;
  speed?: number;
  scriptAttached?: boolean;
  children?: GodotSceneNode[];
}

export interface RunTelemetry {
  logs: string[];
  error?: string;
  gridState?: {
    hero: GridPos;
    reachedGoal: boolean;
    coinsCollected: number;
    totalCoins: number;
    hitHazard: boolean;
    steps: number;
    saidMessages: string[];
  };
  freeformState?: {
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
  };
}

export type ExerciseType =
  | 'concept'
  | 'multiple_choice'
  | 'fill_blank'
  | 'order_lines'
  | 'code_grid'
  | 'code_freeform';

export interface ExerciseGoalCheck {
  requireGoalReached?: boolean;
  minCoins?: number;
  maxSteps?: number;
  minLogs?: number;
  logContains?: string;
  codeMustInclude?: string[];
  minEntities?: number;
  requireUpdateLoop?: boolean;
  requireMovement?: boolean;
  minScore?: number;
  minDrawCalls?: number;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  title: string;
  prompt: string;
  explanation?: string;
  codeSnippet?: string;
  hint?: string;
  // multiple_choice
  options?: string[];
  correctOptionIndex?: number;
  // fill_blank
  blankTemplate?: string;
  blankAnswers?: string[];
  // order_lines
  orderedLines?: string[];
  // code_grid & code_freeform
  starterCode?: string;
  solutionCode?: string;
  starterBlocks?: ScratchBlock[];
  solutionBlocks?: ScratchBlock[];
  gridConfig?: GridWorldConfig;
  goalDescription?: string;
  goalCheck?: ExerciseGoalCheck;
  initialLuauScene?: LuauSceneNode[];
  initialGodotScene?: GodotSceneNode[];
}

export interface Lesson {
  id: string;
  unitId: string;
  languageId: LanguageId;
  title: string;
  subtitle: string;
  xpReward: number;
  isMilestone?: boolean;
  canvasMode?: CanvasMode;
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  languageId: LanguageId;
  tier: DifficultyTier;
  order: number;
  title: string;
  description: string;
  color: string;
  lessons: Lesson[];
}

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  shortName: string;
  category: 'core' | 'specialized';
  tagline: string;
  engineInspiration: string;
  accentColor: string;
  badgeText: string;
  monacoLanguage: string;
  sandboxStarterCode: string;
  sandboxStarterBlocks?: ScratchBlock[];
}
