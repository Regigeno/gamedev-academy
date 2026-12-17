import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Box, FileCode2, Folder, Layers, RotateCcw, Sliders, Terminal } from 'lucide-react';
import type { LuauSceneNode } from '../../types';

interface LuauStudioIDEProps {
  code: string;
  onChange: (code: string) => void;
  onResetCode: () => void;
  sceneNodes: LuauSceneNode[];
  logs: string[];
  error?: string;
}

export const LuauStudioIDE: React.FC<LuauStudioIDEProps> = ({
  code,
  onChange,
  onResetCode,
  sceneNodes,
  logs,
  error,
}) => {
  const flatNodes: LuauSceneNode[] = [];
  const collect = (list: LuauSceneNode[]) => {
    for (const n of list) {
      flatNodes.push(n);
      if (n.children) collect(n.children);
    }
  };
  collect(sceneNodes);

  const [selectedId, setSelectedId] = useState<string>(flatNodes[1]?.id ?? flatNodes[0]?.id ?? '');
  const selectedNode = flatNodes.find((n) => n.id === selectedId) ?? flatNodes[0];

  const renderTree = (nodes: LuauSceneNode[], depth = 0) =>
    nodes.map((node) => (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => setSelectedId(node.id)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className={`w-full flex items-center gap-1.5 py-1 pr-2 text-left text-xs rounded transition ${
            selectedNode?.id === node.id
              ? 'bg-duo-blue/25 text-white font-bold'
              : 'text-slate-300 hover:bg-studio-hover'
          }`}
        >
          {node.className === 'Workspace' ? (
            <Layers className="w-3.5 h-3.5 text-duo-blue shrink-0" />
          ) : node.className === 'Script' ? (
            <FileCode2 className="w-3.5 h-3.5 text-duo-green shrink-0" />
          ) : node.className === 'Folder' ? (
            <Folder className="w-3.5 h-3.5 text-duo-gold shrink-0" />
          ) : (
            <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
          <span className="ml-auto text-[10px] text-slate-500">{node.className}</span>
        </button>
        {node.children && renderTree(node.children, depth + 1)}
      </div>
    ));

  return (
    <div className="flex flex-col rounded-2xl border-2 border-studio-border bg-studio-panel overflow-hidden">
      {/* Studio Ribbon */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#1c2530] border-b border-studio-border">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
            Luau 2D Studio — GameScript.luau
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

      {/* Main Split: Editor + Explorer/Properties */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 h-[310px] bg-[#1e1e1e] border-b lg:border-b-0 lg:border-r border-studio-border">
          <Editor
            height="100%"
            language="lua"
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

        {/* Explorer + Properties */}
        <div className="lg:col-span-4 flex flex-col bg-[#141c24] h-[310px]">
          <div className="flex-1 overflow-y-auto p-2 border-b border-studio-border">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1 mb-1">
              Explorer
            </div>
            {renderTree(sceneNodes)}
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1 mb-1.5">
              <Sliders className="w-3 h-3 text-sky-400" />
              Properties {selectedNode ? `— ${selectedNode.name}` : ''}
            </div>
            {selectedNode ? (
              <div className="space-y-1 text-[11px] font-mono">
                <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                  <span className="text-slate-400">ClassName</span>
                  <span className="text-sky-300">{selectedNode.className}</span>
                </div>
                {selectedNode.x !== undefined && (
                  <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                    <span className="text-slate-400">Position</span>
                    <span className="text-duo-green">
                      ({selectedNode.x}, {selectedNode.y})
                    </span>
                  </div>
                )}
                {selectedNode.w !== undefined && (
                  <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                    <span className="text-slate-400">Size</span>
                    <span className="text-slate-200">
                      ({selectedNode.w}, {selectedNode.h})
                    </span>
                  </div>
                )}
                {selectedNode.anchored !== undefined && (
                  <div className="flex justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                    <span className="text-slate-400">Anchored</span>
                    <span className="text-duo-gold">{String(selectedNode.anchored)}</span>
                  </div>
                )}
                {selectedNode.color && (
                  <div className="flex items-center justify-between px-1.5 py-0.5 bg-studio-panel rounded">
                    <span className="text-slate-400">Color</span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="inline-block w-3 h-3 rounded-sm border border-white/30"
                        style={{ backgroundColor: selectedNode.color }}
                      />
                      <span className="text-slate-200">{selectedNode.color}</span>
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 px-1">Run your script to inspect Workspace Parts.</p>
            )}
          </div>
        </div>
      </div>

      {/* Output Console */}
      <div className="border-t border-studio-border bg-[#0a1015] px-3 py-2 max-h-24 overflow-y-auto">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
          <Terminal className="w-3 h-3 text-sky-400" />
          Studio Output
        </div>
        {error && <div className="font-mono text-xs text-duo-red">Error: {error}</div>}
        {logs.length === 0 && !error ? (
          <p className="font-mono text-xs text-slate-500">Output messages from print() appear here...</p>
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
