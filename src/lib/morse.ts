export const MORSE_CODE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

export const MORSE_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_CODE).map(([char, code]) => [code, char])
);

export const MORSE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface MorseTimings {
  ditMs: number;
  dahMs: number;
  intraCharGapMs: number;
  charGapMs: number;
  wordGapMs: number;
  pressThresholdMs: number;
}

export function getDitDurationMs(wpm: number): number {
  const safeWpm = Math.max(5, Math.min(60, wpm));
  return Math.round(1200 / safeWpm);
}

export function getMorseTimings(wpm: number, farnsworthWpm?: number): MorseTimings {
  const safeCharWpm = Math.max(5, Math.min(60, wpm));
  const ditMs = 1200 / safeCharWpm;
  const dahMs = ditMs * 3;
  const intraCharGapMs = ditMs;

  const effectiveFarnsworth =
    farnsworthWpm !== undefined ? Math.max(5, Math.min(safeCharWpm, farnsworthWpm)) : safeCharWpm;

  let charGapMs = ditMs * 3;
  let wordGapMs = ditMs * 7;

  if (effectiveFarnsworth < safeCharWpm) {
    // ARRL PARIS Farnsworth spacing formula: 31 char units + 19 spacing units = 50 units
    const totalWordMs = 60000 / effectiveFarnsworth;
    const spacingUnitMs = Math.max(ditMs, (totalWordMs - 31 * ditMs) / 19);
    charGapMs = spacingUnitMs * 3;
    wordGapMs = spacingUnitMs * 7;
  }

  return {
    ditMs: Math.round(ditMs),
    dahMs: Math.round(dahMs),
    intraCharGapMs: Math.round(intraCharGapMs),
    charGapMs: Math.round(charGapMs),
    wordGapMs: Math.round(wordGapMs),
    pressThresholdMs: Math.round(ditMs * 2),
  };
}

export function encodeCharToMorse(char: string): string {
  return MORSE_CODE[char.toUpperCase()] ?? '';
}

export function encodeWordToMorse(word: string): string {
  return word
    .toUpperCase()
    .split('')
    .map((ch) => MORSE_CODE[ch] ?? '')
    .filter(Boolean)
    .join(' ');
}

export function decodeMorseSequence(sequence: string): string | null {
  return MORSE_REVERSE[sequence] ?? null;
}

export function hasLongerMorseMatch(prefix: string, allowedChars?: string[]): boolean {
  if (!prefix) return true;
  const entries = allowedChars
    ? allowedChars.map((ch) => MORSE_CODE[ch.toUpperCase()]).filter(Boolean)
    : Object.values(MORSE_CODE);

  return entries.some((code) => code.length > prefix.length && code.startsWith(prefix));
}

export function classifyPressDuration(durationMs: number, ditMs: number): '.' | '-' {
  return durationMs < ditMs * 2 ? '.' : '-';
}

export function formatMorseSymbols(sequence: string): string {
  return sequence
    .replace(/\./g, '·')
    .replace(/-/g, '—')
    .split('')
    .join(' ');
}

export function getMorseUnitLength(char: string): number {
  const code = encodeCharToMorse(char);
  if (!code) return 1;
  let units = 0;
  for (let i = 0; i < code.length; i++) {
    units += code[i] === '-' ? 3 : 1;
    if (i < code.length - 1) units += 1;
  }
  return units;
}
