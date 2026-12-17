import React from 'react';
import Editor from '@monaco-editor/react';
import { Code2, RotateCcw, Terminal } from 'lucide-react';

interface MonacoCodeIDEProps {
  languageLabel: string;
  monacoLanguage: string;
  code: string;
  onChange: (code: string) => void;
  onResetCode: () => void;
  logs: string[];
  error?: string;
  height?: string;
}

export const MonacoCodeIDE: React.FC<MonacoCodeIDEProps> = ({
  languageLabel,
  monacoLanguage,
  code,
  onChange,
  onResetCode,
  logs,
  error,
  height = '340px',
}) => {
  return (
    <div className="flex flex-col rounded-2xl border-2 border-studio-border bg-studio-panel overflow-hidden">
      {/* Editor Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-studio-card border-b border-studio-border">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-duo-green" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
            {languageLabel} Editor
          </span>
        </div>
        <button
          type="button"
          onClick={onResetCode}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-studio-panel hover:bg-studio-hover text-slate-300 border border-studio-border text-xs font-bold transition"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Monaco */}
      <div style={{ height }} className="w-full bg-[#1e1e1e]">
        <Editor
          height="100%"
          language={monacoLanguage}
          theme="vs-dark"
          value={code}
          onChange={(v) => onChange(v ?? '')}
          options={{
            fontSize: 13,
            fontFamily: '"JetBrains Mono", Consolas, monospace',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            lineNumbersMinChars: 3,
            padding: { top: 12, bottom: 12 },
            tabSize: 2,
            automaticLayout: true,
          }}
        />
      </div>

      {/* Console Output */}
      <div className="border-t border-studio-border bg-[#0a1015] px-3 py-2 max-h-28 overflow-y-auto">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
          <Terminal className="w-3.5 h-3.5 text-duo-blue" />
          Console Output
        </div>
        {error && (
          <div className="font-mono text-xs text-duo-red bg-duo-red/10 border border-duo-red/30 rounded-lg px-2 py-1 mb-1">
            Error: {error}
          </div>
        )}
        {logs.length === 0 && !error ? (
          <p className="font-mono text-xs text-slate-500">Run your code to see console logs here...</p>
        ) : (
          <div className="space-y-0.5 font-mono text-xs text-slate-200">
            {logs.map((line, i) => (
              <div key={i} className="leading-snug">
                <span className="text-slate-600 mr-2">&gt;</span>
                {line}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
