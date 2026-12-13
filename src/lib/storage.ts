import {
  createInitialLetterStats,
  type DictionaryLanguage,
  type LetterStat,
} from './keybrAlgorithm';

export type InputMode = 'keyer' | 'copy';
export type HintMode = 'always' | 'on-mistake' | 'hidden';
export type UiLanguage = 'es' | 'en';

export interface AppSettings {
  inputMode: InputMode;
  dictionaryLang: DictionaryLanguage;
  uiLang: UiLanguage;
  wpm: number;
  farnsworthWpm: number;
  targetWpm: number;
  toneHz: number;
  volume: number;
  muted: boolean;
  hintMode: HintMode;
  dailyGoalMinutes: number;
}

export interface LessonRecord {
  id: string;
  timestamp: number;
  wpm: number;
  accuracy: number;
  scoreGained: number;
  wordCount: number;
  durationSec: number;
  inputMode: InputMode;
  dictionaryLang: DictionaryLanguage;
  targetKey: string | null;
  unlockedKey: string | null;
}

export interface PersistedState {
  version: number;
  settings: AppSettings;
  profiles: Record<DictionaryLanguage, Record<string, LetterStat>>;
  lessons: LessonRecord[];
  totalScore: number;
  dailyPractice: {
    dateKey: string;
    seconds: number;
  };
}

const STORAGE_KEY = 'morse_keybr_state_v1';

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState(): PersistedState {
  return {
    version: 1,
    settings: {
      inputMode: 'keyer',
      dictionaryLang: 'es',
      uiLang: 'es',
      wpm: 16,
      farnsworthWpm: 12,
      targetWpm: 14,
      toneHz: 650,
      volume: 0.35,
      muted: false,
      hintMode: 'always',
      dailyGoalMinutes: 15,
    },
    profiles: {
      en: createInitialLetterStats('en'),
      es: createInitialLetterStats('es'),
    },
    lessons: [],
    totalScore: 0,
    dailyPractice: {
      dateKey: getTodayDateKey(),
      seconds: 0,
    },
  };
}

export function loadPersistedState(): PersistedState {
  const defaults = createDefaultState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const today = getTodayDateKey();

    return {
      version: 1,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      profiles: {
        en: {
          ...defaults.profiles.en,
          ...(parsed.profiles?.en ?? {}),
        },
        es: {
          ...defaults.profiles.es,
          ...(parsed.profiles?.es ?? {}),
        },
      },
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons.slice(0, 200) : [],
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      dailyPractice:
        parsed.dailyPractice && parsed.dailyPractice.dateKey === today
          ? parsed.dailyPractice
          : { dateKey: today, seconds: 0 },
    };
  } catch {
    return defaults;
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedState(): PersistedState {
  const fresh = createDefaultState();
  savePersistedState(fresh);
  return fresh;
}
