import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header, type ActiveTab } from './components/Header';
import { MetricsStrip } from './components/MetricsStrip';
import { PracticeStage } from './components/PracticeStage';
import { MorseMapDeck } from './components/MorseMapDeck';
import { StatisticsView } from './components/StatisticsView';
import { GuideView } from './components/GuideView';
import { SettingsModal } from './components/SettingsModal';
import {
  evaluateAndUnlockNext,
  generateLessonWords,
  getKeyOrder,
  getUnlockedKeys,
  recordLetterSample,
  selectTargetKey,
} from './lib/keybrAlgorithm';
import { morseAudio } from './lib/audio';
import { getTranslations } from './lib/i18n';
import {
  clearPersistedState,
  getTodayDateKey,
  loadPersistedState,
  savePersistedState,
  type AppSettings,
  type PersistedState,
} from './lib/storage';

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeChar, setActiveChar] = useState<string | null>(null);
  const [lessonBanner, setLessonBanner] = useState<{
    wpm: number;
    accuracy: number;
    unlockedKey: string | null;
  } | null>(null);

  const externalSelectCharRef = useRef<((char: string) => void) | null>(null);

  const t = useMemo(() => getTranslations(state.settings.uiLang), [state.settings.uiLang]);
  const dictLang = state.settings.dictionaryLang;
  const order = useMemo(() => getKeyOrder(dictLang), [dictLang]);
  const currentStats = state.profiles[dictLang];
  const unlockedKeys = useMemo(
    () => getUnlockedKeys(currentStats, order),
    [currentStats, order]
  );
  const targetKey = useMemo(
    () => selectTargetKey(currentStats, order, state.settings.targetWpm),
    [currentStats, order, state.settings.targetWpm]
  );

  const [words, setWords] = useState<string[]>(() =>
    generateLessonWords({
      unlockedKeys,
      targetKey,
      language: dictLang,
      count: 14,
    })
  );

  // Persist state on changes
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Regenerate words when dictionary language changes
  const prevLangRef = useRef(dictLang);
  useEffect(() => {
    if (prevLangRef.current !== dictLang) {
      prevLangRef.current = dictLang;
      const nextOrder = getKeyOrder(dictLang);
      const nextStats = state.profiles[dictLang];
      const nextUnlocked = getUnlockedKeys(nextStats, nextOrder);
      const nextTarget = selectTargetKey(nextStats, nextOrder, state.settings.targetWpm);
      setWords(
        generateLessonWords({
          unlockedKeys: nextUnlocked,
          targetKey: nextTarget,
          language: dictLang,
          count: 14,
        })
      );
      setLessonBanner(null);
    }
  }, [dictLang, state.profiles, state.settings.targetWpm]);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const handlePreviewChar = useCallback(
    (char: string) => {
      void morseAudio.playChar(char, {
        wpm: state.settings.wpm,
        farnsworthWpm: state.settings.farnsworthWpm,
        freqHz: state.settings.toneHz,
        volume: state.settings.volume,
        muted: state.settings.muted,
      });
    },
    [
      state.settings.farnsworthWpm,
      state.settings.muted,
      state.settings.toneHz,
      state.settings.volume,
      state.settings.wpm,
    ]
  );

  const handleDeckChar = useCallback(
    (char: string) => {
      if (externalSelectCharRef.current) {
        externalSelectCharRef.current(char);
      } else {
        handlePreviewChar(char);
      }
    },
    [handlePreviewChar]
  );

  const handleRecordChar = useCallback(
    (char: string, elapsedMs: number, hadError: boolean) => {
      setState((prev) => {
        const lang = prev.settings.dictionaryLang;
        const nextProfile = recordLetterSample(prev.profiles[lang], char, elapsedMs, hadError);
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [lang]: nextProfile,
          },
        };
      });
    },
    []
  );

  const handleNewLesson = useCallback(() => {
    setWords(
      generateLessonWords({
        unlockedKeys,
        targetKey,
        language: dictLang,
        count: 14,
      })
    );
  }, [dictLang, targetKey, unlockedKeys]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const handleCompleteLesson = useCallback(
    (summary: {
      wpm: number;
      accuracy: number;
      correctChars: number;
      errorChars: number;
      durationSec: number;
    }) => {
      const current = stateRef.current;
      const lang = current.settings.dictionaryLang;
      const langOrder = getKeyOrder(lang);
      const evalResult = evaluateAndUnlockNext(
        current.profiles[lang],
        langOrder,
        current.settings.targetWpm
      );

      const unlockedNow = evalResult.newlyUnlocked;
      const nextUnlockedKeys = getUnlockedKeys(evalResult.stats, langOrder);
      const nextTargetKey = selectTargetKey(
        evalResult.stats,
        langOrder,
        current.settings.targetWpm
      );

      const scoreGained = Math.max(
        10,
        Math.round(summary.wpm * (summary.accuracy / 100) * summary.correctChars * 0.35)
      );
      const today = getTodayDateKey();
      const prevDailySec =
        current.dailyPractice.dateKey === today ? current.dailyPractice.seconds : 0;

      const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        wpm: summary.wpm,
        accuracy: summary.accuracy,
        scoreGained,
        wordCount: words.length,
        durationSec: summary.durationSec,
        inputMode: current.settings.inputMode,
        dictionaryLang: lang,
        targetKey,
        unlockedKey: unlockedNow,
      };

      setState((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [lang]: evalResult.stats,
        },
        lessons: [record, ...prev.lessons].slice(0, 200),
        totalScore: prev.totalScore + scoreGained,
        dailyPractice: {
          dateKey: today,
          seconds: prevDailySec + summary.durationSec,
        },
      }));

      setLessonBanner({
        wpm: summary.wpm,
        accuracy: summary.accuracy,
        unlockedKey: unlockedNow,
      });

      setWords(
        generateLessonWords({
          unlockedKeys: nextUnlockedKeys,
          targetKey: nextTargetKey,
          language: lang,
          count: 14,
        })
      );
    },
    [targetKey, words.length]
  );

  const handleResetAll = useCallback(() => {
    const fresh = clearPersistedState();
    setState(fresh);
    setLessonBanner(null);
    const freshOrder = getKeyOrder(fresh.settings.dictionaryLang);
    const freshStats = fresh.profiles[fresh.settings.dictionaryLang];
    const freshUnlocked = getUnlockedKeys(freshStats, freshOrder);
    const freshTarget = selectTargetKey(freshStats, freshOrder, fresh.settings.targetWpm);
    setWords(
      generateLessonWords({
        unlockedKeys: freshUnlocked,
        targetKey: freshTarget,
        language: fresh.settings.dictionaryLang,
        count: 14,
      })
    );
  }, []);

  const latestLesson = state.lessons[0] ?? null;
  const previousLesson = state.lessons[1] ?? null;

  const currentSpeed = latestLesson ? latestLesson.wpm : 0;
  const speedDelta =
    latestLesson && previousLesson ? latestLesson.wpm - previousLesson.wpm : null;
  const currentAccuracy = latestLesson ? latestLesson.accuracy : 100;
  const accuracyDelta =
    latestLesson && previousLesson ? latestLesson.accuracy - previousLesson.accuracy : null;
  const scoreDelta = latestLesson ? latestLesson.scoreGained : null;

  return (
    <div className="min-h-screen bg-[#232529] text-[#e4e6eb] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setSettingsOpen(true)}
        t={t}
      />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-4 sm:px-6 sm:py-5">
        {activeTab === 'practice' && (
          <div className="space-y-4">
            <MetricsStrip
              order={order}
              stats={currentStats}
              targetKey={targetKey}
              targetWpm={state.settings.targetWpm}
              currentSpeed={currentSpeed}
              speedDelta={speedDelta}
              currentAccuracy={currentAccuracy}
              accuracyDelta={accuracyDelta}
              totalScore={state.totalScore}
              scoreDelta={scoreDelta}
              dailySeconds={state.dailyPractice.seconds}
              dailyGoalMinutes={state.settings.dailyGoalMinutes}
              onPreviewChar={handlePreviewChar}
              t={t}
            />

            <PracticeStage
              words={words}
              settings={state.settings}
              lessonBanner={lessonBanner}
              onUpdateSettings={handleUpdateSettings}
              onRecordChar={handleRecordChar}
              onCompleteLesson={handleCompleteLesson}
              onNewLesson={handleNewLesson}
              onActiveCharChange={setActiveChar}
              onExternalSelectCharRef={externalSelectCharRef}
              t={t}
            />

            <MorseMapDeck
              stats={currentStats}
              targetWpm={state.settings.targetWpm}
              expectedChar={activeChar}
              targetKey={targetKey}
              onSelectChar={handleDeckChar}
              t={t}
            />
          </div>
        )}

        {activeTab === 'stats' && (
          <StatisticsView
            order={order}
            stats={currentStats}
            targetWpm={state.settings.targetWpm}
            lessons={state.lessons}
            onGoPractice={() => setActiveTab('practice')}
            t={t}
          />
        )}

        {activeTab === 'guide' && <GuideView t={t} />}
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={state.settings}
        onUpdateSettings={handleUpdateSettings}
        onResetAll={handleResetAll}
        onClose={() => setSettingsOpen(false)}
        t={t}
      />
    </div>
  );
}
