import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Delete,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  classifyPressDuration,
  decodeMorseSequence,
  encodeCharToMorse,
  formatMorseSymbols,
  getMorseTimings,
  hasLongerMorseMatch,
  MORSE_LETTERS,
} from '../lib/morse';
import { morseAudio } from '../lib/audio';
import type { AppSettings, HintMode, InputMode } from '../lib/storage';
import type { Translations } from '../lib/i18n';

interface PracticeStageProps {
  words: string[];
  settings: AppSettings;
  lessonBanner: { wpm: number; accuracy: number; unlockedKey: string | null } | null;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRecordChar: (char: string, elapsedMs: number, hadError: boolean) => void;
  onCompleteLesson: (summary: {
    wpm: number;
    accuracy: number;
    correctChars: number;
    errorChars: number;
    durationSec: number;
  }) => void;
  onNewLesson: () => void;
  onActiveCharChange: (char: string | null) => void;
  onExternalSelectCharRef: React.MutableRefObject<((char: string) => void) | null>;
  t: Translations;
}

export function PracticeStage({
  words,
  settings,
  lessonBanner,
  onUpdateSettings,
  onRecordChar,
  onCompleteLesson,
  onNewLesson,
  onActiveCharChange,
  onExternalSelectCharRef,
  t,
}: PracticeStageProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [morseBuffer, setMorseBuffer] = useState('');
  const [hadErrorOnChar, setHadErrorOnChar] = useState(false);
  const [mistakeFeedback, setMistakeFeedback] = useState<string | null>(null);
  const [isKeyDown, setIsKeyDown] = useState(false);

  const lessonStartRef = useRef<number | null>(null);
  const charStartRef = useRef<number>(Date.now());
  const correctCountRef = useRef(0);
  const errorCountRef = useRef(0);
  const pressStartRef = useRef<number | null>(null);
  const commitTimerRef = useRef<number | null>(null);
  const wordsKeyRef = useRef('');

  const currentWord = words[wordIndex] ?? '';
  const expectedChar = currentWord[charIndex]?.toUpperCase() ?? null;

  // Reset cursor when a new word list is generated
  useEffect(() => {
    const sig = words.join('|');
    if (sig !== wordsKeyRef.current) {
      wordsKeyRef.current = sig;
      setWordIndex(0);
      setCharIndex(0);
      setMorseBuffer('');
      setHadErrorOnChar(false);
      setMistakeFeedback(null);
      lessonStartRef.current = null;
      charStartRef.current = Date.now();
      correctCountRef.current = 0;
      errorCountRef.current = 0;
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }
    }
  }, [words]);

  useEffect(() => {
    onActiveCharChange(expectedChar);
  }, [expectedChar, onActiveCharChange]);

  // Play word audio automatically in Copy mode when wordIndex changes
  const playCurrentWordAudio = useCallback(() => {
    if (!currentWord) return;
    void morseAudio.playText(currentWord, {
      wpm: settings.wpm,
      farnsworthWpm: settings.farnsworthWpm,
      freqHz: settings.toneHz,
      volume: settings.volume,
      muted: settings.muted,
    });
  }, [currentWord, settings.farnsworthWpm, settings.muted, settings.toneHz, settings.volume, settings.wpm]);

  useEffect(() => {
    if (settings.inputMode === 'copy' && currentWord) {
      const id = window.setTimeout(() => {
        playCurrentWordAudio();
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [settings.inputMode, wordIndex, currentWord, playCurrentWordAudio]);

  useEffect(() => {
    return () => {
      morseAudio.stopAllSequences();
      if (commitTimerRef.current) window.clearTimeout(commitTimerRef.current);
    };
  }, []);

  const advanceCursor = useCallback(
    (charUsed: string, wasErrorBeforeSuccess: boolean) => {
      const now = Date.now();
      if (lessonStartRef.current === null) {
        lessonStartRef.current = charStartRef.current;
      }
      const elapsed = now - charStartRef.current;
      onRecordChar(charUsed, elapsed, wasErrorBeforeSuccess);

      correctCountRef.current += 1;
      setMorseBuffer('');
      setHadErrorOnChar(false);
      setMistakeFeedback(null);
      charStartRef.current = now;

      if (charIndex + 1 < currentWord.length) {
        setCharIndex((prev) => prev + 1);
      } else if (wordIndex + 1 < words.length) {
        setWordIndex((prev) => prev + 1);
        setCharIndex(0);
      } else {
        const totalDurationSec = Math.max(
          1,
          Math.round((now - (lessonStartRef.current ?? now)) / 1000)
        );
        const totalChars = correctCountRef.current + errorCountRef.current;
        const accuracy =
          totalChars > 0 ? Math.round((correctCountRef.current / totalChars) * 1000) / 10 : 100;
        const wpm = Math.round(((correctCountRef.current / 5) / (totalDurationSec / 60)) * 10) / 10;

        onCompleteLesson({
          wpm: Math.min(120, Math.max(1, wpm)),
          accuracy,
          correctChars: correctCountRef.current,
          errorChars: errorCountRef.current,
          durationSec: totalDurationSec,
        });
      }
    },
    [charIndex, currentWord.length, onCompleteLesson, onRecordChar, wordIndex, words.length]
  );

  const registerMistake = useCallback(
    (label: string) => {
      errorCountRef.current += 1;
      setHadErrorOnChar(true);
      setMistakeFeedback(label);
      setMorseBuffer('');
      morseAudio.playErrorTone(settings.volume, settings.muted);
    },
    [settings.muted, settings.volume]
  );

  const commitBuffer = useCallback(
    (seq: string) => {
      if (!seq || !expectedChar) return;
      if (commitTimerRef.current) {
        window.clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }

      const decoded = decodeMorseSequence(seq);
      if (decoded === expectedChar) {
        advanceCursor(expectedChar, hadErrorOnChar);
      } else {
        const shown = decoded ?? '?';
        registerMistake(`${formatMorseSymbols(seq)} (${shown}) ≠ ${expectedChar}`);
      }
    },
    [advanceCursor, expectedChar, hadErrorOnChar, registerMistake]
  );

  const appendMorseSymbol = useCallback(
    (sym: '.' | '-', playSound = true) => {
      if (!expectedChar || settings.inputMode !== 'keyer') return;
      if (lessonStartRef.current === null) {
        lessonStartRef.current = Date.now();
        charStartRef.current = Date.now();
      }
      if (playSound) {
        morseAudio.playElement(sym, settings.wpm, settings.toneHz, settings.volume, settings.muted);
      }

      setMistakeFeedback(null);
      setMorseBuffer((prev) => {
        const next = prev.length >= 6 ? sym : prev + sym;
        if (commitTimerRef.current) window.clearTimeout(commitTimerRef.current);

        const timings = getMorseTimings(settings.wpm, settings.farnsworthWpm);
        const canExtend = hasLongerMorseMatch(next, MORSE_LETTERS);
        const autoDelay = canExtend ? Math.max(460, timings.charGapMs * 1.55) : 160;

        commitTimerRef.current = window.setTimeout(() => {
          commitBuffer(next);
        }, autoDelay);

        return next;
      });
    },
    [
      commitBuffer,
      expectedChar,
      settings.farnsworthWpm,
      settings.inputMode,
      settings.muted,
      settings.toneHz,
      settings.volume,
      settings.wpm,
    ]
  );

  const handleTypedLetter = useCallback(
    (letter: string) => {
      if (!expectedChar) return;
      const upper = letter.toUpperCase();
      if (lessonStartRef.current === null) {
        lessonStartRef.current = Date.now();
        charStartRef.current = Date.now();
      }
      if (upper === expectedChar) {
        advanceCursor(expectedChar, hadErrorOnChar);
      } else {
        registerMistake(`${upper} ≠ ${expectedChar}`);
      }
    },
    [advanceCursor, expectedChar, hadErrorOnChar, registerMistake]
  );

  // Allow clicking on MorseMapDeck tiles to answer in Copy mode (or hear sound in Keyer mode)
  useEffect(() => {
    onExternalSelectCharRef.current = (char: string) => {
      void morseAudio.playChar(char, {
        wpm: settings.wpm,
        farnsworthWpm: settings.farnsworthWpm,
        freqHz: settings.toneHz,
        volume: settings.volume,
        muted: settings.muted,
      });
      if (settings.inputMode === 'copy') {
        handleTypedLetter(char);
      }
    };
  }, [
    handleTypedLetter,
    onExternalSelectCharRef,
    settings.farnsworthWpm,
    settings.inputMode,
    settings.muted,
    settings.toneHz,
    settings.volume,
    settings.wpm,
  ]);

  // Straight-key press/release handlers
  const handleStraightKeyDown = useCallback(() => {
    if (settings.inputMode !== 'keyer' || pressStartRef.current !== null) return;
    pressStartRef.current = performance.now();
    setIsKeyDown(true);
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    morseAudio.startContinuousTone(settings.toneHz, settings.volume, settings.muted);
  }, [settings.inputMode, settings.muted, settings.toneHz, settings.volume]);

  const handleStraightKeyUp = useCallback(() => {
    if (pressStartRef.current === null) return;
    const duration = performance.now() - pressStartRef.current;
    pressStartRef.current = null;
    setIsKeyDown(false);
    morseAudio.stopContinuousTone();

    const { ditMs } = getMorseTimings(settings.wpm, settings.farnsworthWpm);
    const sym = classifyPressDuration(duration, ditMs);
    appendMorseSymbol(sym, false);
  }, [appendMorseSymbol, settings.farnsworthWpm, settings.wpm]);

  // Global keyboard shortcuts for practice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (settings.inputMode === 'keyer') {
        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) handleStraightKeyDown();
          return;
        }
        if (e.key === 'j' || e.key === 'J' || e.key === '.' || e.code === 'ArrowLeft') {
          e.preventDefault();
          appendMorseSymbol('.');
          return;
        }
        if (e.key === 'k' || e.key === 'K' || e.key === '-' || e.code === 'ArrowRight') {
          e.preventDefault();
          appendMorseSymbol('-');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          commitBuffer(morseBuffer);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (commitTimerRef.current) {
            window.clearTimeout(commitTimerRef.current);
            commitTimerRef.current = null;
          }
          setMorseBuffer((prev) => prev.slice(0, -1));
          return;
        }
      } else {
        if (e.key === ' ') {
          e.preventDefault();
          playCurrentWordAudio();
          return;
        }
        if (/^[a-zA-Z]$/.test(e.key)) {
          e.preventDefault();
          handleTypedLetter(e.key);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (settings.inputMode === 'keyer' && e.code === 'Space') {
        e.preventDefault();
        handleStraightKeyUp();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    appendMorseSymbol,
    commitBuffer,
    handleStraightKeyDown,
    handleStraightKeyUp,
    handleTypedLetter,
    morseBuffer,
    playCurrentWordAudio,
    settings.inputMode,
  ]);

  const expectedMorse = expectedChar ? encodeCharToMorse(expectedChar) : '';
  const showHint =
    settings.hintMode === 'always' ||
    (settings.hintMode === 'on-mistake' && hadErrorOnChar);
  const decodedCandidate = morseBuffer ? decodeMorseSequence(morseBuffer) : null;

  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-4">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-white/8 py-2">
        <div
          className="inline-flex items-center rounded-lg bg-[#1c1e22] p-1 border border-white/8"
          role="group"
          aria-label={t.settings.inputMode}
        >
          {(['keyer', 'copy'] as InputMode[]).map((mode) => {
            const active = settings.inputMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ inputMode: mode })}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-[#32363e] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode === 'keyer' ? t.toolbar.modeKeyer : t.toolbar.modeCopy}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Hint mode segmented control */}
          <div
            className="inline-flex items-center rounded-lg bg-[#1c1e22] p-1 border border-white/8"
            role="group"
            aria-label={t.toolbar.hintLabel}
          >
            {(
              [
                { id: 'always', label: t.toolbar.hintAlways },
                { id: 'on-mistake', label: t.toolbar.hintMistake },
                { id: 'hidden', label: t.toolbar.hintHidden },
              ] as Array<{ id: HintMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ hintMode: opt.id })}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  settings.hintMode === opt.id
                    ? 'bg-[#32363e] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={playCurrentWordAudio}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#2a2d33] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#343840] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Volume2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>{t.toolbar.replayWord}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            aria-label={settings.muted ? t.toolbar.unmute : t.toolbar.mute}
            title={settings.muted ? t.toolbar.unmute : t.toolbar.mute}
            className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#2a2d33] p-1.5 text-slate-200 hover:bg-[#343840] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {settings.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNewLesson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#2a2d33] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#343840] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>{t.toolbar.newLesson}</span>
          </button>
        </div>
      </div>

      {/* Lesson Completion / Unlock Banner */}
      {lessonBanner && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200"
        >
          <span className="font-medium">
            {t.stage.lessonBanner}:{' '}
            <strong className="font-mono-code">{lessonBanner.wpm.toFixed(1)} wpm</strong> ·{' '}
            <strong className="font-mono-code">{lessonBanner.accuracy.toFixed(1)}%</strong>
          </span>
          {lessonBanner.unlockedKey && (
            <span className="font-semibold text-sky-300">
              {t.stage.unlockedBanner}{' '}
              <span className="font-mono-code">{lessonBanner.unlockedKey}</span> (
              {formatMorseSymbols(encodeCharToMorse(lessonBanner.unlockedKey))})
            </span>
          )}
        </div>
      )}

      {/* Keybr-Style Monospace Word Stream */}
      <div
        data-testid="word-stream"
        className="rounded-xl border border-white/8 bg-[#1e2024] px-5 py-5 sm:px-7"
      >
        <p className="mb-3 text-xs text-slate-400">
          {settings.inputMode === 'keyer' ? t.stage.keyerPrompt : t.stage.copyPrompt}
        </p>

        <div
          className="font-mono-code text-xl sm:text-[24px] leading-[1.7] tracking-wide select-none flex flex-wrap items-baseline"
          aria-live="polite"
        >
          {words.map((word, wIdx) => {
            const isPastWord = wIdx < wordIndex;
            const isCurrentWord = wIdx === wordIndex;

            return (
              <span key={`${wIdx}-${word}`} className="inline-flex items-baseline">
                <span className="inline-flex">
                  {word.split('').map((ch, cIdx) => {
                    const isPastChar = isPastWord || (isCurrentWord && cIdx < charIndex);
                    const isCurrentChar = isCurrentWord && cIdx === charIndex;

                    let charClass = 'text-slate-200';
                    if (isPastChar) {
                      charClass = 'text-emerald-300/60';
                    } else if (isCurrentChar) {
                      charClass = hadErrorOnChar
                        ? 'text-rose-200 bg-rose-500/25 underline decoration-rose-400 decoration-2 underline-offset-4 rounded-xs px-0.5'
                        : 'text-white bg-sky-500/25 underline decoration-sky-400 decoration-2 underline-offset-4 rounded-xs px-0.5';
                    }

                    return (
                      <span
                        key={cIdx}
                        data-active={isCurrentChar ? 'true' : undefined}
                        className={`transition-colors ${charClass}`}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </span>
                {wIdx < words.length - 1 && (
                  <span className="mx-2 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {/* Live Keying / Hint Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-3.5">
          <div className="flex flex-wrap items-center gap-5">
            {/* Active expected character + optional Morse hint */}
            {expectedChar && (
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/12 font-mono-code text-lg font-bold text-white">
                  {expectedChar}
                </span>
                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-400">{t.toolbar.hintLabel}</div>
                  <div className="font-mono-code text-sm font-semibold text-sky-300">
                    {showHint ? formatMorseSymbols(expectedMorse) : '• • •'}
                  </div>
                </div>
              </div>
            )}

            {/* Live Morse buffer in Keyer mode */}
            {settings.inputMode === 'keyer' && (
              <div className="flex items-center gap-3 border-l border-white/10 pl-5">
                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-400">{t.stage.decodedPreview}</div>
                  <div className="flex items-center gap-2 font-mono-code text-base font-semibold min-h-[24px]">
                    {morseBuffer ? (
                      <>
                        <span className="text-amber-300">{formatMorseSymbols(morseBuffer)}</span>
                        <span className="text-slate-500">→</span>
                        <span className="text-white">{decodedCandidate ?? '?'}</span>
                      </>
                    ) : (
                      <span className="text-xs font-normal text-slate-500">
                        {t.stage.waitingInput}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {mistakeFeedback && (
            <div
              role="alert"
              className="font-mono-code text-xs font-medium text-rose-300"
            >
              {mistakeFeedback}
            </div>
          )}
        </div>

        {/* Tactile Telegraph Key & Dit/Dah Paddles (Keyer mode) */}
        {settings.inputMode === 'keyer' && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleStraightKeyDown();
              }}
              onPointerUp={() => handleStraightKeyUp()}
              onPointerLeave={() => {
                if (pressStartRef.current !== null) handleStraightKeyUp();
              }}
              className={`inline-flex items-center gap-2.5 rounded-lg border px-5 py-2.5 text-sm font-semibold transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isKeyDown
                  ? 'border-sky-400 bg-sky-500/25 text-white scale-[0.98]'
                  : 'border-white/14 bg-[#2a2d34] text-slate-100 hover:bg-[#343840]'
              }`}
            >
              <Radio className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>{t.stage.straightKeyLabel}</span>
              <span className="text-[11px] font-normal text-slate-400">
                ({t.stage.straightKeyHint})
              </span>
            </button>

            <button
              type="button"
              onClick={() => appendMorseSymbol('.')}
              className="inline-flex items-center justify-center rounded-lg border border-white/12 bg-[#2a2d34] px-4 py-2.5 font-mono-code text-sm font-semibold text-slate-100 hover:bg-[#343840] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {t.stage.ditButton}
            </button>

            <button
              type="button"
              onClick={() => appendMorseSymbol('-')}
              className="inline-flex items-center justify-center rounded-lg border border-white/12 bg-[#2a2d34] px-4 py-2.5 font-mono-code text-sm font-semibold text-slate-100 hover:bg-[#343840] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {t.stage.dahButton}
            </button>

            {morseBuffer && (
              <>
                <button
                  type="button"
                  onClick={() => commitBuffer(morseBuffer)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.stage.commitButton}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (commitTimerRef.current) {
                      window.clearTimeout(commitTimerRef.current);
                      commitTimerRef.current = null;
                    }
                    setMorseBuffer((prev) => prev.slice(0, -1));
                  }}
                  aria-label={t.stage.clearButton}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#25282e] px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-[#30343c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Delete className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.stage.clearButton}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
