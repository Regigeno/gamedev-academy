import React, { useEffect, useState } from 'react';
import { FolderOpen, Globe, Heart, Plus, Save, Trash2 } from 'lucide-react';
import { InteractiveCodingStudio } from '../components/ide/InteractiveCodingStudio';
import { useAuth } from '../context/AuthContext';
import { LANGUAGE_MAP, LANGUAGES } from '../curriculum';
import { api } from '../lib/api';
import type { CanvasMode, LanguageId, SavedProject, ScratchBlock } from '../types';

export const SandboxPage: React.FC = () => {
  const { activeLanguage, refreshSession } = useAuth();
  const [languageId, setLanguageId] = useState<LanguageId>(activeLanguage);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('freeform');
  const [title, setTitle] = useState('My 2D Game Prototype');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState(LANGUAGE_MAP[activeLanguage].sandboxStarterCode);
  const [blocks, setBlocks] = useState<ScratchBlock[]>(
    LANGUAGE_MAP[activeLanguage].sandboxStarterBlocks ?? [],
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [myProjects, setMyProjects] = useState<SavedProject[]>([]);
  const [communityProjects, setCommunityProjects] = useState<SavedProject[]>([]);
  const [tab, setTab] = useState<'mine' | 'community'>('mine');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadProjects = async () => {
    try {
      const [mine, comm] = await Promise.all([api.getMyProjects(), api.getCommunityProjects()]);
      setMyProjects(mine.projects);
      setCommunityProjects(comm.projects);
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleSelectLanguage = (lang: LanguageId) => {
    setLanguageId(lang);
    setEditingId(null);
    setTitle(`My ${LANGUAGE_MAP[lang].name} 2D Game`);
    setCode(LANGUAGE_MAP[lang].sandboxStarterCode);
    setBlocks(LANGUAGE_MAP[lang].sandboxStarterBlocks ?? []);
  };

  const handleSave = async () => {
    setSaveMessage(null);
    try {
      if (editingId) {
        await api.updateProject(editingId, {
          title,
          description,
          languageId,
          canvasMode,
          code,
          blocksJson: languageId === 'scratch' ? JSON.stringify(blocks) : null,
        });
        setSaveMessage('Project updated!');
      } else {
        const res = await api.createProject({
          title,
          description,
          languageId,
          canvasMode,
          code,
          blocksJson: languageId === 'scratch' ? JSON.stringify(blocks) : null,
          isPublic: true,
        });
        setEditingId(res.project.id);
        setSaveMessage('Saved to your account & published to Community!');
        await refreshSession();
      }
      await loadProjects();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const handleOpenProject = (proj: SavedProject, editable: boolean) => {
    setLanguageId(proj.languageId);
    setCanvasMode(proj.canvasMode);
    setTitle(proj.title);
    setDescription(proj.description);
    setCode(proj.code);
    if (proj.blocksJson) {
      try {
        setBlocks(JSON.parse(proj.blocksJson));
      } catch {
        setBlocks([]);
      }
    }
    setEditingId(editable ? proj.id : null);
    setSaveMessage(editable ? `Loaded "${proj.title}"` : `Remixing "${proj.title}"`);
  };

  const handleDelete = async (id: string) => {
    await api.deleteProject(id);
    if (editingId === id) setEditingId(null);
    await loadProjects();
  };

  const handleLike = async (id: string) => {
    await api.likeProject(id);
    await loadProjects();
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">2D Game Sandbox</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Build, run, and save custom 2D games in any of the 8 supported languages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Game title..."
            className="px-3.5 py-2 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-bold text-white"
          />
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 duo-btn-green text-xs uppercase tracking-wider"
          >
            <Save className="w-4 h-4" />
            {editingId ? 'Update' : 'Save Game'}
          </button>
          <button
            type="button"
            onClick={() => handleSelectLanguage(languageId)}
            className="flex items-center gap-1 px-3 py-2 duo-btn-card text-xs"
          >
            <Plus className="w-4 h-4" />
            New
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="px-4 py-2.5 rounded-2xl bg-duo-green/15 border border-duo-green/40 text-duo-green text-xs font-extrabold">
          {saveMessage}
        </div>
      )}

      {/* Language & Canvas Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => handleSelectLanguage(l.id)}
              className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition ${
                languageId === l.id
                  ? 'border-duo-blue bg-duo-blue/20 text-white'
                  : 'border-studio-border bg-studio-panel text-slate-400 hover:text-white'
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-studio-panel border border-studio-border">
          {(['freeform', 'grid'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setCanvasMode(m)}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold uppercase ${
                canvasMode === m ? 'bg-duo-green text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m === 'freeform' ? '60fps Canvas' : 'Grid World'}
            </button>
          ))}
        </div>
      </div>

      {/* Live IDE + 2D Engine */}
      <InteractiveCodingStudio
        languageId={languageId}
        mode={canvasMode}
        code={code}
        onCodeChange={setCode}
        starterCode={LANGUAGE_MAP[languageId].sandboxStarterCode}
        blocks={blocks}
        onBlocksChange={setBlocks}
        starterBlocks={LANGUAGE_MAP[languageId].sandboxStarterBlocks ?? []}
      />

      {/* Saved & Community Projects */}
      <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold uppercase ${
              tab === 'mine' ? 'bg-duo-blue text-slate-950' : 'bg-studio-card text-slate-300'
            }`}
          >
            <FolderOpen className="w-4 h-4" /> My Saved Games ({myProjects.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('community')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold uppercase ${
              tab === 'community' ? 'bg-duo-blue text-slate-950' : 'bg-studio-card text-slate-300'
            }`}
          >
            <Globe className="w-4 h-4" /> Community Showcase ({communityProjects.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(tab === 'mine' ? myProjects : communityProjects).map((proj) => (
            <div
              key={proj.id}
              className="rounded-2xl bg-studio-card border border-studio-border p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-studio-panel text-duo-blue">
                    {LANGUAGE_MAP[proj.languageId]?.name ?? proj.languageId}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {proj.user ? `by ${proj.user.displayName}` : proj.canvasMode}
                  </span>
                </div>
                <h3 className="font-extrabold text-white text-sm">{proj.title}</h3>
                {proj.description && (
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{proj.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-studio-border/60">
                <button
                  type="button"
                  onClick={() => handleOpenProject(proj, tab === 'mine')}
                  className="text-xs font-extrabold text-duo-green hover:underline"
                >
                  {tab === 'mine' ? 'Open & Edit' : 'Play / Remix'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLike(proj.id)}
                    className="flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-duo-red"
                  >
                    <Heart className="w-3.5 h-3.5" /> {proj.likes}
                  </button>
                  {tab === 'mine' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(proj.id)}
                      className="text-slate-500 hover:text-duo-red"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {(tab === 'mine' ? myProjects : communityProjects).length === 0 && (
            <p className="text-sm text-slate-400 col-span-full py-4">
              No projects yet—hit Save Game above to store your first 2D game!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
