import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { CanvasMode, ScratchBlock } from '../../types';

const CATEGORY_COLORS: Record<ScratchBlock['category'], string> = {
  events: 'bg-[#ffbf00] border-[#cc9900] text-slate-950',
  motion: 'bg-[#4c97ff] border-[#3373cc] text-white',
  looks: 'bg-[#9966ff] border-[#774dcb] text-white',
  control: 'bg-[#ffab19] border-[#cf8b17] text-slate-950',
  sensing: 'bg-[#5cb1d6] border-[#2e8eb8] text-slate-950',
  variables: 'bg-[#ff8c1a] border-[#db6e00] text-white',
};

const PALETTE_BLOCKS: Omit<ScratchBlock, 'id'>[] = [
  { type: 'move_right', category: 'motion', label: 'move right', params: { steps: 1 } },
  { type: 'move_left', category: 'motion', label: 'move left', params: { steps: 1 } },
  { type: 'move_up', category: 'motion', label: 'move up', params: { steps: 1 } },
  { type: 'move_down', category: 'motion', label: 'move down', params: { steps: 1 } },
  { type: 'jump', category: 'motion', label: 'jump over hazard', params: {} },
  { type: 'move_steps', category: 'motion', label: 'move steps', params: { steps: 20 } },
  { type: 'turn_right', category: 'motion', label: 'turn right deg', params: { degrees: 15 } },
  { type: 'change_x', category: 'motion', label: 'change x by', params: { dx: 5 } },
  { type: 'change_y', category: 'motion', label: 'change y by', params: { dy: -5 } },
  { type: 'say', category: 'looks', label: 'say', params: { text: 'Let us go!' } },
  { type: 'set_color', category: 'looks', label: 'set color', params: { color: '#58cc02' } },
  { type: 'repeat', category: 'control', label: 'repeat times', params: { times: 3 }, children: [] },
  { type: 'forever', category: 'control', label: 'forever loop', params: {}, children: [] },
  {
    type: 'if_key_pressed',
    category: 'sensing',
    label: 'if key pressed',
    params: { key: 'ArrowRight' },
    children: [],
  },
  { type: 'spawn_coin', category: 'variables', label: 'spawn star at', params: { x: 420, y: 180 } },
  { type: 'change_score', category: 'variables', label: 'change score by', params: { amount: 10 } },
];

interface ScratchWorkspaceProps {
  mode: CanvasMode;
  blocks: ScratchBlock[];
  onChange: (blocks: ScratchBlock[]) => void;
  onResetBlocks: () => void;
}

export const ScratchWorkspace: React.FC<ScratchWorkspaceProps> = ({
  mode,
  blocks,
  onChange,
  onResetBlocks,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ScratchBlock['category']>('all');
  const [targetContainerId, setTargetContainerId] = useState<string | null>(null);

  const makeId = () => `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const appendToTree = (
    list: ScratchBlock[],
    containerId: string | null,
    newBlock: ScratchBlock,
  ): ScratchBlock[] => {
    if (!containerId) {
      // If root starts with `when_flag_clicked`, append into it automatically
      if (list.length > 0 && list[0].type === 'when_flag_clicked') {
        return [
          {
            ...list[0],
            children: [...(list[0].children ?? []), newBlock],
          },
          ...list.slice(1),
        ];
      }
      return [...list, newBlock];
    }
    return list.map((b) => {
      if (b.id === containerId) {
        return { ...b, children: [...(b.children ?? []), newBlock] };
      }
      if (b.children) {
        return { ...b, children: appendToTree(b.children, containerId, newBlock) };
      }
      return b;
    });
  };

  const addBlock = (tpl: Omit<ScratchBlock, 'id'>) => {
    const fresh: ScratchBlock = {
      ...tpl,
      id: makeId(),
      params: tpl.params ? { ...tpl.params } : undefined,
      children: tpl.children ? [] : undefined,
    };
    onChange(appendToTree(blocks, targetContainerId, fresh));
  };

  const removeFromTree = (list: ScratchBlock[], id: string): ScratchBlock[] =>
    list
      .filter((b) => b.id !== id)
      .map((b) => (b.children ? { ...b, children: removeFromTree(b.children, id) } : b));

  const moveInTree = (list: ScratchBlock[], id: string, dir: -1 | 1): ScratchBlock[] => {
    const idx = list.findIndex((b) => b.id === id);
    if (idx >= 0) {
      const target = idx + dir;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    }
    return list.map((b) => (b.children ? { ...b, children: moveInTree(b.children, id, dir) } : b));
  };

  const updateParamInTree = (
    list: ScratchBlock[],
    id: string,
    key: string,
    val: string | number,
  ): ScratchBlock[] =>
    list.map((b) => {
      if (b.id === id) {
        return { ...b, params: { ...(b.params ?? {}), [key]: val } };
      }
      if (b.children) {
        return { ...b, children: updateParamInTree(b.children, id, key, val) };
      }
      return b;
    });

  const filteredPalette = PALETTE_BLOCKS.filter((b) => {
    if (selectedCategory !== 'all' && b.category !== selectedCategory) return false;
    if (mode === 'grid' && ['forever', 'if_key_pressed', 'move_steps', 'turn_right', 'change_x', 'change_y', 'spawn_coin'].includes(b.type)) {
      return false;
    }
    return true;
  });

  const renderBlock = (block: ScratchBlock, isRoot = false) => {
    const colorClass = CATEGORY_COLORS[block.category];
    const isContainer =
      block.type === 'when_flag_clicked' ||
      block.type === 'repeat' ||
      block.type === 'forever' ||
      block.type === 'if_key_pressed';
    const isSelectedContainer = targetContainerId === block.id;

    return (
      <div key={block.id} className="space-y-1">
        <div
          className={`flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl border-b-4 font-extrabold text-xs shadow-sm ${colorClass} ${
            isSelectedContainer ? 'ring-2 ring-white' : ''
          }`}
        >
          <span>{block.label}</span>

          {block.params &&
            Object.entries(block.params).map(([k, v]) =>
              k === 'key' ? (
                <select
                  key={k}
                  value={String(v)}
                  onChange={(e) => onChange(updateParamInTree(blocks, block.id, k, e.target.value))}
                  className="px-1.5 py-0.5 rounded-md bg-white/90 text-slate-900 text-xs font-bold"
                >
                  <option value="ArrowRight">Right Arrow</option>
                  <option value="ArrowLeft">Left Arrow</option>
                  <option value="ArrowUp">Up Arrow</option>
                  <option value="ArrowDown">Down Arrow</option>
                  <option value=" ">Space</option>
                </select>
              ) : (
                <input
                  key={k}
                  type={typeof v === 'number' ? 'number' : 'text'}
                  value={v}
                  onChange={(e) =>
                    onChange(
                      updateParamInTree(
                        blocks,
                        block.id,
                        k,
                        typeof v === 'number' ? Number(e.target.value) : e.target.value,
                      ),
                    )
                  }
                  className="w-16 px-1.5 py-0.5 rounded-md bg-white/90 text-slate-900 text-xs font-mono font-bold"
                />
              ),
            )}

          <div className="ml-auto flex items-center gap-1">
            {isContainer && (
              <button
                type="button"
                onClick={() => setTargetContainerId(isSelectedContainer ? null : block.id)}
                className="px-1.5 py-0.5 rounded bg-black/20 hover:bg-black/35 text-[10px] font-bold"
                title="Add new blocks inside this block"
              >
                {isSelectedContainer ? 'Adding Inside' : '+ Nest'}
              </button>
            )}
            {!isRoot && (
              <>
                <button
                  type="button"
                  onClick={() => onChange(moveInTree(blocks, block.id, -1))}
                  className="p-0.5 rounded bg-black/15 hover:bg-black/30"
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(moveInTree(blocks, block.id, 1))}
                  className="p-0.5 rounded bg-black/15 hover:bg-black/30"
                  title="Move down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(removeFromTree(blocks, block.id))}
                  className="p-0.5 rounded bg-black/15 hover:bg-red-600 hover:text-white"
                  title="Delete block"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>

        {isContainer && (
          <div className="ml-5 pl-3 border-l-4 border-white/20 space-y-1.5 py-1">
            {(block.children ?? []).length === 0 ? (
              <div className="text-[11px] text-slate-500 italic py-1">
                Click blocks on the left to snap them here...
              </div>
            ) : (
              block.children!.map((child) => renderBlock(child, false))
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col rounded-2xl border-2 border-studio-border bg-studio-panel overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-studio-card border-b border-studio-border">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#ffbf00]">
          Scratch Visual Block Workspace
        </span>
        <button
          type="button"
          onClick={onResetBlocks}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-studio-panel hover:bg-studio-hover text-slate-300 border border-studio-border text-xs font-bold"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Blocks
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[370px]">
        {/* Palette */}
        <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-studio-border p-3 bg-[#101920] flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            {(['all', 'motion', 'looks', 'control', 'sensing', 'variables'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase transition ${
                  selectedCategory === cat
                    ? 'bg-duo-blue text-slate-950'
                    : 'bg-studio-card text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 overflow-y-auto max-h-[300px] pr-1">
            {filteredPalette.map((tpl, idx) => (
              <button
                key={`${tpl.type}-${idx}`}
                type="button"
                onClick={() => addBlock(tpl)}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl border-b-4 text-xs font-extrabold transition hover:brightness-110 active:translate-y-0.5 ${
                  CATEGORY_COLORS[tpl.category]
                }`}
              >
                <span>{tpl.label}</span>
                <Plus className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        {/* Script Assembly Area */}
        <div className="md:col-span-7 p-3 bg-[#0d151c] overflow-y-auto max-h-[360px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Active Script Stack
            </span>
            {targetContainerId && (
              <button
                type="button"
                onClick={() => setTargetContainerId(null)}
                className="text-[11px] text-duo-blue hover:underline font-bold"
              >
                Exit nesting
              </button>
            )}
          </div>
          <div className="space-y-2">{blocks.map((b) => renderBlock(b, b.type === 'when_flag_clicked'))}</div>
        </div>
      </div>
    </div>
  );
};
