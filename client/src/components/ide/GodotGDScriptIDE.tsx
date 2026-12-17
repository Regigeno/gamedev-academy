import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Cpu, GitBranch, Radio, RotateCcw, SlidersHorizontal, Terminal } from 'lucide-react';
import type { GodotSceneNode } from '../../types';

interface GodotGDScriptIDEProps {
  code: string;
  onChange: (code: string) => void;
  onResetCode: () => void;
  sceneNodes: GodotSceneNode[];
  logs: string[];
  error?: string;
}

export const GodotGDScriptIDE: React.FC<GodotGDScriptIDEProps> = ({
  code,
  onChange,
  onResetCode,
  sceneNodes,
  logs,
  error,
}) => {
  const flat: GodotSceneNode[] = [];
  const walk = (list: GodotSceneNode[]) => {
    for (const n of list) {
      flat.push(n);
      if (n.children) walk(n.children);
    }
  };
  walk(sceneNodes);

  const [selectedId, setSelectedId] = useState<string>(flat[1]?.id ?? flat[0]?.id ?? '');
  const [rightTab, setRightTab] = useState<'inspector' | 'signals'>('inspector');
  const selected = flat.find((n) => n.id === selectedId) ?? flat[0];

  const renderTree = (nodes: GodotSceneNode[], depth = 0) =>
    nodes.map((node) => (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => setSelectedId(node.id)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className={`w-full flex items-center gap-1.5 py-1 pr-2 text-left text-xs rounded transition ${
            selected?.id === node.id
              ? 'bg-[#478cbf]/30 text-white font-bold'
              : 'text-slate-300 hover:bg-studio-hover'
          }`}
        >
          <GitBranch className="w-3 h-3 text-[#478cbf] shrink-0" />
          <span className="truncate">{node.name}</span>
          <span className="ml-auto text-[10px] text-slate-500">{node.nodeType}</span>
        </button>
        {node.children && renderTree(node.children, depth + 1)}
      </div>
    ));

  return (
    <div className="flex flex-col rounded-2xl border-2 border-studio-border bg-studio-panel overflow-hidden">
      {/* Godot Top Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#1c2635] border-b border-studio-border">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#478cbf]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#8cc2ee]">
            Godot 2D — player.gd
          </span>
        </div>
        <button
          type="button"
          onClick={onResetCode}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-studio-panel hover:bg-studio-hover text-slate-300 border border-studio-border text-xs font-bold"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Scene Tree */}
        <div className="lg:col-span-3 bg-[#151e29] p-2 border-b lg:border-b-0 lg:border-r border-studio-border max-h-[310px] overflow-y-auto">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1 mb-1">
            Scene Tree
          </div>
          {renderTree(sceneNodes)}
        </div>

        {/* Script Editor */}
        <div className="lg:col-span-6 h-[310px] bg-[#1e1e1e] border-b lg:border-b-0 lg:border-r border-studio-border">
          <Editor
            height="100%"
            language="python"
            theme="vs-dark"
            value={code}
            onChange={(v) => onChange(v ?? '')}
            options={{
              fontSize: 13,
              fontFamily: '"JetBrains Mono", Consolas, monospace',
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbersMinChars: 3,
              padding: { top: 10, bottom: 10 },
              automaticLayout: true,
            }}
          />
        </div>

        {/* Inspector / Signals */}
        <div className="lg:col-span-3 bg-[#151e29] p-2 max-h-[310px] overflow-y-auto">
          <div className="flex gap-1 mb-2">
            <button
              type="button"
              onClick={() => setRightTab('inspector')}
              className={`flex-1 flex items-center justify-center gap-1 py-1 rounded text-[10px] font-extrabold uppercase ${
                rightTab === 'inspector' ? 'bg-[#478cbf] text-white' : 'bg-studio-panel text-slate-400'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              Inspector
            </button>
            <button
              type="button"
              onClick={() => setRightTab('signals')}
              className={`flex-1 flex items-center justify-center gap-1 py-1 rounded text-[10px] font-extrabold uppercase ${
                rightTab === 'signals' ? 'bg-[#478cbf] text-white' : 'bg-studio-panel text-slate-400'
              }`}
            >
              <Radio className="w-3 h-3" />
              Signals
            </button>
          </div>

          {rightTab === 'inspector' && selected ? (
            <div className="space-y-1 text-[11px] font-mono">
              <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                <span className="text-slate-400">Type</span>
                <span className="text-[#8cc2ee]">{selected.nodeType}</span>
              </div>
              {selected.x !== undefined && (
                <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                  <span className="text-slate-400">position</span>
                  <span className="text-duo-green">
                    ({selected.x}, {selected.y})
                  </span>
                </div>
              )}
              {selected.vx !== undefined && (
                <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                  <span className="text-slate-400">velocity</span>
                  <span className="text-duo-gold">
                    ({selected.vx}, {selected.vy})
                  </span>
                </div>
              )}
              {selected.scriptAttached && (
                <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                  <span className="text-slate-400">Script</span>
                  <span className="text-duo-purple">player.gd</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1 text-[11px] font-mono text-slate-300">
              <div className="px-1.5 py-1 rounded bg-studio-panel">ready()</div>
              <div className="px-1.5 py-1 rounded bg-studio-panel">body_entered(body)</div>
              <div className="px-1.5 py-1 rounded bg-studio-panel">area_entered(area)</div>
              <div className="px-1.5 py-1 rounded bg-studio-panel">tree_exited()</div>
            </div>
          )}
        </div>
      </div>

      {/* Output */}
      <div className="border-t border-studio-border bg-[#0a1015] px-3 py-2 max-h-24 overflow-y-auto">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
          <Terminal className="w-3 h-3 text-[#478cbf]" />
          Godot Output
        </div>
        {error && <div className="font-mono text-xs text-duo-red">Error: {error}</div>}
        {logs.length === 0 && !error ? (
          <p className="font-mono text-xs text-slate-500">Output from print() appears here...</p>
        ) : (
          logs.map((l, idx) => (
            <div key={idx} className="font-mono text-xs text-slate-200">
              {l}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
