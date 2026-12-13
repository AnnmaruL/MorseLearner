import { getKeySummary, type KeyHealthStatus, type LetterStat } from '../lib/keybrAlgorithm';
import { encodeCharToMorse, formatMorseSymbols } from '../lib/morse';
import type { Translations } from '../lib/i18n';

interface MorseMapDeckProps {
  stats: Record<string, LetterStat>;
  targetWpm: number;
  expectedChar: string | null;
  targetKey: string | null;
  onSelectChar: (char: string) => void;
  t: Translations;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

function getDeckTileColor(status: KeyHealthStatus, isExpected: boolean): string {
  if (isExpected) {
    return 'bg-[#354457] text-white border-sky-400 ring-2 ring-sky-400 shadow-[0_0_0_2px_rgba(56,189,248,0.18)]';
  }
  switch (status) {
    case 'locked':
      return 'bg-[#26282d] text-slate-500 border-white/6 opacity-65 hover:opacity-90';
    case 'uncalibrated':
      return 'bg-[#3a3e47] text-slate-100 border-white/12 hover:bg-[#444954]';
    case 'slow':
      return 'bg-[#6b2d2d] text-rose-100 border-rose-400/40 hover:bg-[#7d3636]';
    case 'learning':
      return 'bg-[#6d5422] text-amber-100 border-amber-400/40 hover:bg-[#806328]';
    case 'mastered':
      return 'bg-[#2c5938] text-emerald-100 border-emerald-400/40 hover:bg-[#356b43]';
  }
}

export function MorseMapDeck({
  stats,
  targetWpm,
  expectedChar,
  targetKey,
  onSelectChar,
  t,
}: MorseMapDeckProps) {
  const expectedUpper = expectedChar ? expectedChar.toUpperCase() : null;

  return (
    <section
      aria-label={t.stage.morseMapTitle}
      className="mx-auto w-full max-w-[820px] rounded-xl border border-white/8 bg-[#1d1f23] p-3.5 sm:p-4"
    >
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold text-slate-300">{t.stage.morseMapTitle}</h2>
        <p className="text-[11px] text-slate-400">{t.stage.morseMapSubtitle}</p>
      </div>

      <div className="space-y-1.5">
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className={`flex flex-wrap sm:flex-nowrap justify-center gap-1 sm:gap-1.5 ${
              rowIdx === 1 ? 'sm:pl-4' : rowIdx === 2 ? 'sm:pl-9' : ''
            }`}
          >
            {row.map((ch) => {
              const stat = stats[ch];
              const summary = stat
                ? getKeySummary(stat, targetWpm)
                : { status: 'locked' as KeyHealthStatus, wpm: 0, accuracy: 0, confidence: 0 };
              const morseAscii = encodeCharToMorse(ch);
              const morseDisplay = formatMorseSymbols(morseAscii);
              const isExpected = expectedUpper === ch;
              const isTarget = targetKey === ch;

              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onSelectChar(ch)}
                  aria-label={`${ch}, Morse ${morseAscii}${isExpected ? ', active letter' : ''}`}
                  className={`relative flex h-11 sm:h-12 w-[52px] sm:w-[64px] flex-col items-center justify-between rounded-lg border px-1.5 py-1.5 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${getDeckTileColor(
                    summary.status,
                    isExpected
                  )}`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono-code text-xs font-bold leading-none">
                      {ch}
                    </span>
                    {isTarget && (
                      <span
                        className="text-[9px] font-mono-code text-sky-300"
                        title={t.metrics.currentKey}
                      >
                        ★
                      </span>
                    )}
                  </div>
                  <span className="font-mono-code text-[10px] sm:text-[11px] font-medium tracking-tight leading-none text-current/90 whitespace-nowrap">
                    {morseDisplay}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
