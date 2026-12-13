import { getKeySummary, type LetterStat } from '../lib/keybrAlgorithm';
import { encodeCharToMorse, formatMorseSymbols } from '../lib/morse';
import type { LessonRecord } from '../lib/storage';
import type { Translations } from '../lib/i18n';

interface StatisticsViewProps {
  order: string[];
  stats: Record<string, LetterStat>;
  targetWpm: number;
  lessons: LessonRecord[];
  onGoPractice: () => void;
  t: Translations;
}

export function StatisticsView({
  order,
  stats,
  targetWpm,
  lessons,
  onGoPractice,
  t,
}: StatisticsViewProps) {
  const unlockedCount = order.filter((ch) => stats[ch]?.unlocked).length;
  const avgSpeed =
    lessons.length > 0
      ? lessons.reduce((acc, l) => acc + l.wpm, 0) / lessons.length
      : 0;
  const avgAccuracy =
    lessons.length > 0
      ? lessons.reduce((acc, l) => acc + l.accuracy, 0) / lessons.length
      : 0;

  const maxChartWpm = Math.max(targetWpm * 1.4, 28);

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-white" style={{ textWrap: 'balance' }}>
          {t.stats.title}
        </h1>
        <p className="text-sm text-slate-400">{t.stats.subtitle}</p>
      </header>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-white/8 bg-[#1e2024] p-4">
          <div className="text-xs text-slate-400">{t.stats.totalLessons}</div>
          <div className="mt-1 font-mono-code text-2xl font-bold text-white">
            {lessons.length}
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#1e2024] p-4">
          <div className="text-xs text-slate-400">{t.stats.avgSpeed}</div>
          <div className="mt-1 font-mono-code text-2xl font-bold text-white">
            {avgSpeed.toFixed(1)} <span className="text-sm font-normal text-slate-400">wpm</span>
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#1e2024] p-4">
          <div className="text-xs text-slate-400">{t.stats.avgAccuracy}</div>
          <div className="mt-1 font-mono-code text-2xl font-bold text-white">
            {lessons.length > 0 ? `${avgAccuracy.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#1e2024] p-4">
          <div className="text-xs text-slate-400">{t.stats.unlockedKeys}</div>
          <div className="mt-1 font-mono-code text-2xl font-bold text-white">
            {unlockedCount} <span className="text-sm font-normal text-slate-400">/ {order.length}</span>
          </div>
        </div>
      </div>

      {/* Per-letter Speed Breakdown */}
      <section className="rounded-xl border border-white/8 bg-[#1e2024] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">{t.stats.perLetterTitle}</h2>
            <p className="text-xs text-slate-400">{t.stats.perLetterSubtitle}</p>
          </div>
          <span className="font-mono-code text-xs text-sky-300">
            Target: {targetWpm} wpm
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {order.map((ch) => {
            const stat = stats[ch];
            const summary = stat
              ? getKeySummary(stat, targetWpm)
              : { status: 'locked' as const, wpm: 0, accuracy: 0, confidence: 0 };
            const pct = Math.min(100, Math.round((summary.wpm / maxChartWpm) * 100));
            const targetPct = Math.min(100, Math.round((targetWpm / maxChartWpm) * 100));

            let barColor = 'bg-slate-600';
            let statusText = t.metrics.legendLocked;
            if (summary.status === 'uncalibrated') {
              barColor = 'bg-slate-400';
              statusText = t.metrics.legendUncalibrated;
            } else if (summary.status === 'slow') {
              barColor = 'bg-rose-500';
              statusText = t.metrics.legendSlow;
            } else if (summary.status === 'learning') {
              barColor = 'bg-amber-400';
              statusText = t.metrics.legendLearning;
            } else if (summary.status === 'mastered') {
              barColor = 'bg-emerald-500';
              statusText = t.metrics.legendMastered;
            }

            return (
              <div
                key={ch}
                className="flex items-center gap-3 rounded-lg border border-white/6 bg-[#24272c] px-3 py-2"
              >
                <span className="font-mono-code w-5 text-sm font-bold text-white">{ch}</span>
                <span className="font-mono-code w-16 text-xs text-slate-400 whitespace-nowrap">
                  {formatMorseSymbols(encodeCharToMorse(ch))}
                </span>

                <div className="relative h-2.5 flex-1 overflow-hidden rounded-sm bg-[#191b1f]">
                  <div
                    className={`h-full transition-[width] duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-[1.5px] bg-sky-400/70"
                    style={{ left: `${targetPct}%` }}
                    aria-hidden="true"
                  />
                </div>

                <div className="w-44 shrink-0 text-right font-mono-code text-xs text-slate-300 whitespace-nowrap">
                  {summary.status === 'locked' ? (
                    <span className="text-slate-500">{statusText}</span>
                  ) : (
                    <span>
                      {summary.wpm > 0 ? `${summary.wpm.toFixed(1)} wpm` : `${stat.samples}/8`} ·{' '}
                      <span className="text-slate-400">{statusText}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Lesson History */}
      <section className="rounded-xl border border-white/8 bg-[#1e2024] p-5 sm:p-6">
        <h2 className="mb-4 text-base font-semibold text-white">{t.stats.recentTitle}</h2>

        {lessons.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-white/8 bg-[#24272c] p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-100">{t.stats.emptyTitle}</div>
              <p className="text-xs text-slate-400">{t.stats.emptyBody}</p>
            </div>
            <button
              type="button"
              onClick={onGoPractice}
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {t.stats.goPractice}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">{t.stats.colDate}</th>
                  <th className="py-2 pr-4 font-medium">{t.stats.colMode}</th>
                  <th className="py-2 pr-4 font-medium">{t.stats.colSpeed}</th>
                  <th className="py-2 pr-4 font-medium">{t.stats.colAccuracy}</th>
                  <th className="py-2 pr-4 font-medium">{t.stats.colTarget}</th>
                  <th className="py-2 text-right font-medium">{t.stats.colScore}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 font-mono-code text-slate-200">
                {lessons.slice(0, 20).map((lesson) => (
                  <tr key={lesson.id}>
                    <td className="py-2.5 pr-4 font-sans text-slate-400">
                      {new Date(lesson.timestamp).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4 font-sans text-slate-300">
                      {lesson.inputMode === 'keyer' ? 'Keyer' : 'Copy'} ({lesson.dictionaryLang.toUpperCase()})
                    </td>
                    <td className="py-2.5 pr-4">{lesson.wpm.toFixed(1)} wpm</td>
                    <td className="py-2.5 pr-4">{lesson.accuracy.toFixed(1)}%</td>
                    <td className="py-2.5 pr-4 text-sky-300">{lesson.targetKey ?? '—'}</td>
                    <td className="py-2.5 text-right text-emerald-300">+{lesson.scoreGained}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
