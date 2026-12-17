import type { FreeformCanvasEngine } from '../engine/FreeformCanvasEngine';
import type { GridAction } from '../engine/GridWorldEngine';
import type { GodotSceneNode, LanguageId, LuauSceneNode, ScratchBlock } from '../types';
import { runCSharp } from './csharpRuntime';
import { runGDScript } from './gdscriptRuntime';
import { runJsOrHtml5 } from './jsHtml5Runtime';
import { runLua, runLuau } from './luaLuauRuntime';
import { runPython } from './pythonRuntime';
import { runScratchBlocks } from './scratchRuntime';

export interface UnifiedRunParams {
  languageId: LanguageId;
  mode: 'grid' | 'freeform';
  code: string;
  blocks?: ScratchBlock[];
  engine?: FreeformCanvasEngine;
  onLuauScene?: (nodes: LuauSceneNode[]) => void;
  onGodotScene?: (nodes: GodotSceneNode[]) => void;
}

export interface UnifiedRunResult {
  gridActions: GridAction[];
  logs: string[];
  error?: string;
}

export function executeLanguageCode(params: UnifiedRunParams): UnifiedRunResult {
  switch (params.languageId) {
    case 'javascript':
      return runJsOrHtml5({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
        isHtml5: false,
      });
    case 'html5':
      return runJsOrHtml5({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
        isHtml5: true,
      });
    case 'python':
      return runPython({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
      });
    case 'lua':
      return runLua({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
      });
    case 'luau':
      return runLuau({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
        onSceneUpdate: params.onLuauScene,
      });
    case 'csharp':
      return runCSharp({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
      });
    case 'gdscript':
      return runGDScript({
        code: params.code,
        mode: params.mode,
        engine: params.engine,
        onSceneUpdate: params.onGodotScene,
      });
    case 'scratch':
      return runScratchBlocks({
        blocks: params.blocks ?? [],
        mode: params.mode,
        engine: params.engine,
      });
  }
}
