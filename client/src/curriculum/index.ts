import type { LanguageId, Lesson, Unit } from '../types';
import { LANGUAGE_MAP, LANGUAGES } from './languages';
import { CORE_LANGUAGE_TRACKS } from './tracks/coreLanguages';
import { SPECIALIZED_LANGUAGE_TRACKS } from './tracks/specializedLanguages';

export { LANGUAGES, LANGUAGE_MAP };

export const CURRICULUM_BY_LANGUAGE: Record<LanguageId, Unit[]> = {
  ...CORE_LANGUAGE_TRACKS,
  ...SPECIALIZED_LANGUAGE_TRACKS,
};

export function getUnitsForLanguage(languageId: LanguageId): Unit[] {
  return CURRICULUM_BY_LANGUAGE[languageId] ?? CURRICULUM_BY_LANGUAGE.python;
}

export function getAllLessonsForLanguage(languageId: LanguageId): Lesson[] {
  return getUnitsForLanguage(languageId).flatMap((u) => u.lessons);
}

export function getLessonById(lessonId: string): Lesson | undefined {
  for (const units of Object.values(CURRICULUM_BY_LANGUAGE)) {
    for (const unit of units) {
      const found = unit.lessons.find((l) => l.id === lessonId);
      if (found) return found;
    }
  }
  return undefined;
}

export interface PracticeQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'pq-1',
    question: 'Why do 2D game loops multiply movement speed by delta time (`dt`)?',
    options: [
      'To keep movement speed consistent regardless of monitor frame rate',
      'To make sprites double in size every second',
      'To pause the game automatically',
      'To save files to disk',
    ],
    correctIndex: 0,
    explanation: 'Multiplying by `dt` (elapsed seconds per frame) makes motion frame-rate independent.',
  },
  {
    id: 'pq-2',
    question: 'In Godot GDScript, which method runs every physics frame for a `CharacterBody2D`?',
    options: ['_physics_process(delta)', '_on_exit()', 'love.draw()', 'Start()'],
    correctIndex: 0,
    explanation: 'Godot calls `_physics_process(delta)` at a fixed tick rate for smooth physics movement.',
  },
  {
    id: 'pq-3',
    question: 'In 2D screen coordinates (HTML5 Canvas, Godot, Pygame), increasing `y` moves a sprite in which direction?',
    options: ['Downward', 'Upward', 'Leftward', 'Into 3D depth'],
    correctIndex: 0,
    explanation: 'The origin `(0, 0)` is at the top-left corner, so positive Y points downward.',
  },
  {
    id: 'pq-4',
    question: 'In Luau (Roblox Studio), how do you create a new Part from code?',
    options: ['Instance.new("Part")', 'new GameObject.Part()', 'create_part()', 'canvas.getContext("Part")'],
    correctIndex: 0,
    explanation: '`Instance.new("Part")` instantiates a new Part object that you can parent to `workspace`.',
  },
];
