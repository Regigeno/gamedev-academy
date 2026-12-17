import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Flame,
  Gem,
  Heart,
  HelpCircle,
  Sparkles,
  Star,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { InteractiveCodingStudio } from '../components/ide/InteractiveCodingStudio';
import { useAuth } from '../context/AuthContext';
import { evaluateGoalCheck } from '../runtimes/helpers';
import type { BadgeDef, Lesson, RunTelemetry, ScratchBlock } from '../types';

interface LessonPlayerPageProps {
  lesson: Lesson;
  onExit: () => void;
}

export const LessonPlayerPage: React.FC<LessonPlayerPageProps> = ({ lesson, onExit }) => {
  const { user, completeLesson, loseHeart } = useAuth();
  const [exIdx, setExIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [feedback, setFeedback] = useState('');
  const [showHint, setShowHint] = useState(false);

  // Exercise-specific states
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [blankInput, setBlankInput] = useState('');
  const [lineOrder, setLineOrder] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [blocks, setBlocks] = useState<ScratchBlock[]>([]);
  const [lastTelemetry, setLastTelemetry] = useState<RunTelemetry | null>(null);

  // Completion summary
  const [completionSummary, setCompletionSummary] = useState<{
    earnedXp: number;
    gemsEarned: number;
    stars: number;
    leveledUp: boolean;
    newlyUnlockedBadges: BadgeDef[];
  } | null>(null);

  const exercise = lesson.exercises[exIdx];
  const progressPct = Math.round(((exIdx + (status === 'correct' ? 1 : 0)) / lesson.exercises.length) * 100);

  // Initialize state whenever the exercise changes
  useEffect(() => {
    if (!exercise) return;
    setStatus('idle');
    setFeedback('');
    setShowHint(false);
    setSelectedChoice(null);
    setBlankInput('');
    setLastTelemetry(null);

    if (exercise.type === 'order_lines' && exercise.orderedLines) {
      // Deterministic shuffle so lines aren't already solved
      const arr = [...exercise.orderedLines];
      if (arr.length > 1) {
        const first = arr.shift()!;
        arr.push(first);
      }
      setLineOrder(arr);
    }
    if (exercise.type === 'code_grid' || exercise.type === 'code_freeform') {
      setCode(exercise.starterCode ?? '');
      setBlocks(exercise.starterBlocks ? structuredClone(exercise.starterBlocks) : []);
    }
  }, [exercise]);

  const moveOrderLine = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= lineOrder.length) return;
    const copy = [...lineOrder];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setLineOrder(copy);
  };

  const handleCorrect = (msg: string) => {
    setStatus('correct');
    setFeedback(msg);
    setCombo((c) => c + 1);
  };

  const handleWrong = async (msg: string) => {
    setStatus('wrong');
    setFeedback(msg);
    setMistakes((m) => m + 1);
    setCombo(0);
    await loseHeart().catch(() => {});
  };

  const handleCheck = async () => {
    if (!exercise) return;

    if (exercise.type === 'concept') {
      handleCorrect('Concept mastered! Let us put it into action.');
      return;
    }

    if (exercise.type === 'multiple_choice') {
      if (selectedChoice === null) return;
      if (selectedChoice === exercise.correctOptionIndex) {
        handleCorrect(exercise.explanation || 'Spot on!');
      } else {
        await handleWrong('Not quite! Check the explanation and try again.');
      }
      return;
    }

    if (exercise.type === 'fill_blank') {
      const normalized = blankInput.trim();
      const allowed = (exercise.blankAnswers ?? []).map((a) => a.trim().toLowerCase());
      if (allowed.includes(normalized.toLowerCase())) {
        handleCorrect(exercise.explanation || 'Exact match!');
      } else {
        await handleWrong('Double-check the syntax keyword or operator and try again.');
      }
      return;
    }

    if (exercise.type === 'order_lines') {
      const target = exercise.orderedLines ?? [];
      const matches = target.every((line, i) => lineOrder[i] === line);
      if (matches) {
        handleCorrect('Clean logic sequence! Your game code runs in the right order.');
      } else {
        await handleWrong('Almost! Look closely at indentation and function definition before calling it.');
      }
      return;
    }

    if (exercise.type === 'code_grid' || exercise.type === 'code_freeform') {
      if (!lastTelemetry) {
        setStatus('wrong');
        setFeedback('Press the green Run / Green Flag button on the 2D preview first, then click Check!');
        return;
      }
      const evalRes = evaluateGoalCheck(exercise.goalCheck, lastTelemetry, code);
      if (evalRes.passed) {
        handleCorrect(evalRes.feedback);
      } else {
        await handleWrong(evalRes.feedback);
      }
    }
  };

  const handleContinue = async () => {
    if (exIdx + 1 < lesson.exercises.length) {
      setExIdx((i) => i + 1);
      return;
    }

    // Complete lesson and save to DB
    const totalGradable = Math.max(1, lesson.exercises.length);
    const score = Math.max(50, Math.round(((totalGradable - mistakes * 0.5) / totalGradable) * 100));
    const clampedScore = Math.min(100, mistakes === 0 ? 100 : score);
    const comboBonus = Math.min(25, combo * 5);

    const summary = await completeLesson({
      languageId: lesson.languageId,
      unitId: lesson.unitId,
      lessonId: lesson.id,
      score: clampedScore,
      baseXp: lesson.xpReward,
      comboBonus,
    });
    setCompletionSummary(summary);
  };

  const handleApplySolution = () => {
    if (exercise.solutionCode) setCode(exercise.solutionCode);
    if (exercise.solutionBlocks) setBlocks(structuredClone(exercise.solutionBlocks));
  };

  const canCheck = useMemo(() => {
    if (!exercise) return false;
    if (exercise.type === 'multiple_choice') return selectedChoice !== null;
    if (exercise.type === 'fill_blank') return blankInput.trim().length > 0;
    return true;
  }, [exercise, selectedChoice, blankInput]);

  // Celebration Screen
  if (completionSummary) {
    return (
      <div className="min-h-screen bg-studio-bg flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-studio-panel border-2 border-duo-gold/50 p-8 text-center shadow-2xl">
          <div className="w-20 h-20 rounded-3xl bg-duo-gold/20 border-2 border-duo-gold flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-10 h-10 text-duo-gold" />
          </div>
          <h1 className="text-3xl font-black text-white mb-1">Lesson Complete!</h1>
          <p className="text-sm text-slate-300 mb-6">{lesson.title}</p>

          <div className="flex justify-center gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 ${
                  s <= completionSummary.stars ? 'text-duo-gold fill-duo-gold' : 'text-slate-600'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="rounded-2xl bg-studio-card border border-studio-border p-4">
              <div className="text-xs font-extrabold uppercase text-slate-400">XP Earned</div>
              <div className="text-2xl font-black text-duo-green mt-1">
                +{completionSummary.earnedXp} XP
              </div>
            </div>
            <div className="rounded-2xl bg-studio-card border border-studio-border p-4">
              <div className="text-xs font-extrabold uppercase text-slate-400">Gems Earned</div>
              <div className="text-2xl font-black text-duo-blue mt-1 flex items-center justify-center gap-1">
                <Gem className="w-5 h-5" />+{completionSummary.gemsEarned}
              </div>
            </div>
          </div>

          {completionSummary.leveledUp && (
            <div className="mb-4 p-3 rounded-2xl bg-duo-purple/20 border border-duo-purple/40 text-duo-purple font-extrabold text-sm">
              Level Up! You reached Level {user?.level}!
            </div>
          )}

          {completionSummary.newlyUnlockedBadges.length > 0 && (
            <div className="mb-6 p-4 rounded-2xl bg-duo-gold/10 border border-duo-gold/30 text-left">
              <div className="text-xs font-black uppercase text-duo-gold mb-2 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> New Badge(s) Unlocked!
              </div>
              {completionSummary.newlyUnlockedBadges.map((b) => (
                <div key={b.id} className="text-sm font-bold text-white">
                  {b.title} — <span className="text-slate-300 font-normal">{b.description}</span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            className="w-full py-3.5 duo-btn-green text-sm uppercase tracking-wider"
          >
            Back to Skill Path
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-studio-bg flex flex-col">
      {/* Top Lesson Progress Header */}
      <header className="px-4 lg:px-8 py-4 border-b-2 border-studio-border bg-studio-panel flex items-center gap-4">
        <button
          type="button"
          onClick={onExit}
          className="p-2 rounded-xl hover:bg-studio-hover text-slate-400 hover:text-white transition"
          title="Exit lesson"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1 h-4 rounded-full bg-studio-bg border border-studio-border overflow-hidden">
          <div
            className="h-full bg-duo-green transition-all duration-300 rounded-full"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        {combo >= 2 && (
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-duo-orange/20 border border-duo-orange/40 text-duo-orange text-xs font-black">
            <Flame className="w-4 h-4 fill-duo-orange" /> {combo}x Combo
          </div>
        )}

        <div className="flex items-center gap-1.5 font-black text-sm text-duo-red">
          <Heart className="w-5 h-5 fill-duo-red" />
          <span>{user?.hearts ?? 5}</span>
        </div>
      </header>

      {/* Main Exercise Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 lg:px-8 py-6">
        <div className="mb-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-duo-blue mb-1">
            {lesson.title} • Challenge {exIdx + 1} of {lesson.exercises.length}
          </div>
          <h1 className="text-2xl font-black text-white">{exercise.title}</h1>
          <p className="text-slate-300 mt-1 text-sm sm:text-base">{exercise.prompt}</p>
        </div>

        {/* Concept Card */}
        {exercise.type === 'concept' && (
          <div className="max-w-2xl space-y-4">
            {exercise.codeSnippet && (
              <pre className="p-5 rounded-2xl bg-[#0b1218] border-2 border-studio-border font-mono text-sm text-duo-green overflow-x-auto leading-relaxed">
                {exercise.codeSnippet}
              </pre>
            )}
            {exercise.explanation && (
              <div className="p-4 rounded-2xl bg-duo-blue/10 border border-duo-blue/30 text-sm text-slate-200">
                {exercise.explanation}
              </div>
            )}
          </div>
        )}

        {/* Multiple Choice */}
        {exercise.type === 'multiple_choice' && (
          <div className="max-w-2xl space-y-3">
            {(exercise.options ?? []).map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={status === 'correct'}
                onClick={() => {
                  setSelectedChoice(idx);
                  if (status === 'wrong') setStatus('idle');
                }}
                className={`w-full text-left px-5 py-4 rounded-2xl border-2 font-bold text-sm transition flex items-center gap-3 ${
                  selectedChoice === idx
                    ? 'border-duo-blue bg-duo-blue/15 text-white'
                    : 'border-studio-border bg-studio-panel hover:bg-studio-hover text-slate-200'
                }`}
              >
                <span className="w-7 h-7 rounded-lg bg-studio-bg border border-studio-border flex items-center justify-center font-mono text-xs font-black text-slate-400">
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        )}

        {/* Fill in the Blank */}
        {exercise.type === 'fill_blank' && (
          <div className="max-w-2xl space-y-4">
            <pre className="p-5 rounded-2xl bg-[#0b1218] border-2 border-studio-border font-mono text-sm text-slate-200 overflow-x-auto">
              {exercise.blankTemplate}
            </pre>
            <div>
              <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1.5">
                Type the missing piece (`___`)
              </label>
              <input
                type="text"
                value={blankInput}
                onChange={(e) => {
                  setBlankInput(e.target.value);
                  if (status === 'wrong') setStatus('idle');
                }}
                placeholder="Type your answer..."
                className="w-full max-w-sm px-4 py-3 rounded-2xl bg-studio-panel border-2 border-studio-border focus:border-duo-blue outline-none font-mono text-sm font-bold text-white"
              />
            </div>
          </div>
        )}

        {/* Order Lines */}
        {exercise.type === 'order_lines' && (
          <div className="max-w-2xl space-y-2.5">
            {lineOrder.map((line, idx) => (
              <div
                key={`${line}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-studio-panel border-2 border-studio-border"
              >
                <code className="font-mono text-sm text-duo-green whitespace-pre">{line}</code>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveOrderLine(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg bg-studio-card hover:bg-studio-hover border border-studio-border disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOrderLine(idx, 1)}
                    disabled={idx === lineOrder.length - 1}
                    className="p-1.5 rounded-lg bg-studio-card hover:bg-studio-hover border border-studio-border disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live 2D Coding Challenge (Grid or Freeform) */}
        {(exercise.type === 'code_grid' || exercise.type === 'code_freeform') && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-studio-panel border border-studio-border">
              <div className="text-xs sm:text-sm font-bold text-duo-gold">
                Goal: <span className="text-slate-100">{exercise.goalDescription}</span>
              </div>
              <div className="flex items-center gap-2">
                {exercise.hint && (
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-studio-card hover:bg-studio-hover border border-studio-border text-xs font-bold text-duo-blue"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Hint
                  </button>
                )}
                {(exercise.solutionCode || exercise.solutionBlocks) && (
                  <button
                    type="button"
                    onClick={handleApplySolution}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-studio-card hover:bg-studio-hover border border-studio-border text-xs font-bold text-duo-purple"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Load Solution
                  </button>
                )}
              </div>
            </div>

            {showHint && exercise.hint && (
              <div className="px-4 py-3 rounded-2xl bg-duo-blue/10 border border-duo-blue/30 text-xs sm:text-sm text-sky-200">
                <strong>Hint:</strong> {exercise.hint}
              </div>
            )}

            <InteractiveCodingStudio
              languageId={lesson.languageId}
              mode={exercise.type === 'code_grid' ? 'grid' : 'freeform'}
              code={code}
              onCodeChange={setCode}
              starterCode={exercise.starterCode ?? ''}
              blocks={blocks}
              onBlocksChange={setBlocks}
              starterBlocks={exercise.starterBlocks ?? []}
              gridConfig={exercise.gridConfig}
              initialLuauScene={exercise.initialLuauScene}
              initialGodotScene={exercise.initialGodotScene}
              onTelemetry={setLastTelemetry}
            />
          </div>
        )}
      </main>

      {/* Bottom Sticky Check / Feedback Footer */}
      <footer
        className={`border-t-2 px-4 lg:px-8 py-4 transition-colors ${
          status === 'correct'
            ? 'bg-duo-green/15 border-duo-green/40'
            : status === 'wrong'
              ? 'bg-duo-red/15 border-duo-red/40'
              : 'bg-studio-panel border-studio-border'
        }`}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {status === 'correct' && (
              <>
                <CheckCircle2 className="w-7 h-7 text-duo-green shrink-0" />
                <div>
                  <div className="font-black text-duo-green text-sm">Awesome!</div>
                  <div className="text-xs sm:text-sm text-slate-200">{feedback}</div>
                </div>
              </>
            )}
            {status === 'wrong' && (
              <>
                <XCircle className="w-7 h-7 text-duo-red shrink-0" />
                <div>
                  <div className="font-black text-duo-red text-sm">Keep Trying</div>
                  <div className="text-xs sm:text-sm text-slate-200">{feedback}</div>
                </div>
              </>
            )}
          </div>

          {status === 'correct' ? (
            <button
              type="button"
              onClick={handleContinue}
              className="px-8 py-3 duo-btn-green text-sm uppercase tracking-wider ml-auto"
            >
              {exIdx + 1 < lesson.exercises.length ? 'Continue' : 'Finish Lesson'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheck}
              disabled={!canCheck}
              className="px-8 py-3 duo-btn-green text-sm uppercase tracking-wider ml-auto disabled:opacity-40"
            >
              {exercise.type === 'concept' ? 'Got It!' : 'Check Answer'}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
