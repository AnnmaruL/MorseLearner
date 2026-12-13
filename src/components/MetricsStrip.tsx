import { Volume2 } from 'lucide-react';
import { getKeySummary, type KeyHealthStatus, type LetterStat } from '../lib/keybrAlgorithm';
import { encodeCharToMorse, formatMorseSymbols } from '../lib/morse';
import type { Translations } from '../lib/i18n';

interface MetricsStripProps {
  order: string[];
  stats: Record<string, LetterStat>;
  targetKey: string | null;
  targetWpm: number;
  currentSpeed: number;
  speedDelta: number | null;
  currentAccuracy: number;
  accuracyDelta: number | null;
  totalScore: number;
  scoreDelta: number | null;
  dailySeconds: number;
  dailyGoalMinutes: number;
  onPreviewChar: (char: string) => void;
  t: Translations;
}

export function getStatusTileClasses(status: KeyHealthStatus): string {
  switch (status) {
    case 'locked':
      return 'bg-[#2a2c31] text-slate-500 border-white/6 opacity-60';
    case 'uncalibrated':
      return 'bg-[#42464f] text-slate-200 border-white/15';
    case 'slow':
      return 'bg-[#7a2e2e] text-rose-100 border-rose-400/50';
    case 'learning':
      return 'bg-[#785c22] text-amber-100 border-amber-400/50';
    case 'mastered':
      return 'bg-[#2f633d] text-emerald-100 border-emerald-400/50';
  }
}

function getStatusLabel(status: KeyHealthStatus, t: Translations): string {
  switch (status) {
    case 'locked':
      return t.metrics.legendLocked;
    case 'uncalibrated':
      return t.metrics.legendUncalibrated;
    case 'slow':
      return t.metrics.legendSlow;
    case 'learning':
      return t.metrics.legendLearning;
    case 'mastered':
      return t.metrics.legendMastered;
  }
}

export function MetricsStrip({
  order,
  stats,
  targetKey,
  targetWpm,
  currentSpeed,
  speedDelta,
  currentAccuracy,
  accuracyDelta,
  totalScore,
  scoreDelta,
  dailySeconds,
  dailyGoalMinutes,
  onPreviewChar,
  t,
}: MetricsStripProps) {
  const dailyGoalSec = Math.max(60, dailyGoalMinutes * 60);
  const goalPct = Math.min(100, Math.round((dailySeconds / dailyGoalSec) * 100));
  const allUnlocked = order.every((ch) => stats[ch]?.unlocked);

  const renderDelta = (delta: number | null, suffix: string, decimals = 1) => {
    if (delta === null || Math.abs(delta) < 0.05) return null;
    const sign = delta > 0 ? '↑+' : '↓';
    const cls = delta > 0 ? 'text-emerald-400' : 'text-rose-400';
    return (
      <span className={`ml-1 text-xs ${cls}`}>
        ({sign}
        {decimals === 0 ? Math.round(delta) : delta.toFixed(decimals)}
        {suffix})
      </span>
    );
  };

  return (
    <section aria-label="Metrics" className="mx-auto w-full max-w-[1040px] space-y-2 text-sm">
      {/* Row 1: Speed · Accuracy · Score */}
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[128px_1fr] sm:items-baseline sm:gap-3">
        <span className="text-xs font-medium text-slate-400 sm:text-right">{t.metrics.speed}:</span>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 font-mono-code text-sm text-slate-200">
          <span>
            <strong className="font-semibold text-white">{currentSpeed.toFixed(1)}</strong> wpm
            {renderDelta(speedDelta, ' wpm', 1)}
          </span>
          <span>
            <span className="font-sans text-xs font-medium text-slate-400 mr-1.5">
              {t.metrics.accuracy}:
            </span>
            <strong className="font-semibold text-white">{currentAccuracy.toFixed(1)}%</strong>
            {renderDelta(accuracyDelta, '%', 1)}
          </span>
          <span>
            <span className="font-sans text-xs font-medium text-slate-400 mr-1.5">
              {t.metrics.score}:
            </span>
            <strong className="font-semibold text-white">{totalScore.toLocaleString()}</strong>
            {renderDelta(scoreDelta, '', 0)}
          </span>
        </div>
      </div>

      {/* Row 2: All keys progression strip */}
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[128px_1fr] sm:items-start sm:gap-3">
        <span className="text-xs font-medium text-slate-400 sm:pt-1 sm:text-right">
          {t.metrics.allKeys}:
        </span>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1" role="list" aria-label={t.metrics.allKeys}>
            {order.map((ch) => {
              const stat = stats[ch];
              const summary = stat
                ? getKeySummary(stat, targetWpm)
                : { status: 'locked' as KeyHealthStatus, wpm: 0, accuracy: 0, confidence: 0 };
              const isTarget = targetKey === ch;
              const statusLabel = getStatusLabel(summary.status, t);
              const morse = formatMorseSymbols(encodeCharToMorse(ch));

              return (
                <button
                  key={ch}
                  type="button"
                  role="listitem"
                  onClick={() => onPreviewChar(ch)}
                  title={`${ch} (${morse}) · ${statusLabel}${summary.wpm > 0 ? ` · ${summary.wpm} wpm` : ''}`}
                  aria-label={`${ch}, ${statusLabel}, Morse ${encodeCharToMorse(ch)}`}
                  className={`relative inline-flex h-7 w-6 items-center justify-center rounded border font-mono-code text-xs font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${getStatusTileClasses(
                    summary.status
                  )} ${isTarget ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#232529]' : ''}`}
                >
                  {ch}
                  {isTarget && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 left-1 right-1 h-[2px] rounded-full bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Unboxed legend with text + color swatches */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#2a2c31] border border-white/15" aria-hidden="true" />
              {t.metrics.legendLocked}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#42464f] border border-white/20" aria-hidden="true" />
              {t.metrics.legendUncalibrated}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#7a2e2e] border border-rose-400/50" aria-hidden="true" />
              {t.metrics.legendSlow}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#785c22] border border-amber-400/50" aria-hidden="true" />
              {t.metrics.legendLearning}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#2f633d] border border-emerald-400/50" aria-hidden="true" />
              {t.metrics.legendMastered}
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: Current target key & Daily goal compactly aligned */}
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-[128px_1fr] sm:items-center sm:gap-3">
        <span className="text-xs font-medium text-slate-400 sm:text-right">
          {t.metrics.currentKey}:
        </span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
          {targetKey ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPreviewChar(targetKey)}
                className="inline-flex items-center gap-2 rounded border border-sky-400/40 bg-sky-500/12 px-2.5 py-1 font-mono-code text-xs font-semibold text-sky-200 hover:bg-sky-500/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <span>{targetKey}</span>
                <span className="text-sky-300/90">{formatMorseSymbols(encodeCharToMorse(targetKey))}</span>
                <Volume2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              </button>
              {allUnlocked && (
                <span className="text-slate-400">{t.metrics.allUnlocked}</span>
              )}
            </div>
          ) : (
            <span className="text-slate-300">{t.metrics.allUnlocked}</span>
          )}

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-slate-400">{t.metrics.dailyGoal}:</span>
            <span className="font-mono-code text-xs text-slate-300 whitespace-nowrap">
              {goalPct}% / {dailyGoalMinutes} {t.metrics.minutes}
            </span>
            <div
              className="h-2 w-28 sm:w-44 overflow-hidden rounded-sm border border-white/10 bg-[#1c1e22]"
              role="progressbar"
              aria-valuenow={goalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t.metrics.dailyGoal}
            >
              <div
                className="h-full bg-emerald-500/80 transition-[width] duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
