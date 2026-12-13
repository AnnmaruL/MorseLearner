import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AppSettings, UiLanguage } from '../lib/storage';
import type { DictionaryLanguage } from '../lib/keybrAlgorithm';
import type { Translations } from '../lib/i18n';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onClose: () => void;
  t: Translations;
}

export function SettingsModal({
  open,
  settings,
  onUpdateSettings,
  onResetAll,
  onClose,
  t,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-xl border border-white/12 bg-[#1e2024] p-6 text-slate-100 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-white/8 pb-4">
          <div>
            <h2 id="settings-title" className="font-display text-lg font-bold text-white">
              {t.settings.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.settings.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.settings.close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#2b2e35] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 text-sm">
          {/* Languages */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">{t.settings.uiLanguage}</span>
              <select
                value={settings.uiLang}
                onChange={(e) => onUpdateSettings({ uiLang: e.target.value as UiLanguage })}
                className="w-full rounded-lg border border-white/12 bg-[#262930] px-3 py-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                {t.settings.dictionaryLanguage}
              </span>
              <select
                value={settings.dictionaryLang}
                onChange={(e) =>
                  onUpdateSettings({ dictionaryLang: e.target.value as DictionaryLanguage })
                }
                className="w-full rounded-lg border border-white/12 bg-[#262930] px-3 py-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <option value="es">Español (EAOSRN...)</option>
                <option value="en">English (ENITRL...)</option>
              </select>
            </label>
          </div>

          {/* Character WPM */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300">{t.settings.charSpeed}</span>
              <span className="font-mono-code text-sky-300">{settings.wpm} wpm</span>
            </div>
            <input
              type="range"
              min={8}
              max={35}
              step={1}
              value={settings.wpm}
              onChange={(e) => {
                const nextWpm = Number(e.target.value);
                onUpdateSettings({
                  wpm: nextWpm,
                  farnsworthWpm: Math.min(settings.farnsworthWpm, nextWpm),
                });
              }}
              className="w-full accent-sky-400"
            />
          </label>

          {/* Farnsworth WPM */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300">{t.settings.farnsworthSpeed}</span>
              <span className="font-mono-code text-sky-300">{settings.farnsworthWpm} wpm</span>
            </div>
            <input
              type="range"
              min={6}
              max={settings.wpm}
              step={1}
              value={Math.min(settings.farnsworthWpm, settings.wpm)}
              onChange={(e) => onUpdateSettings({ farnsworthWpm: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </label>

          {/* Keybr Target WPM */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300">{t.settings.targetThreshold}</span>
              <span className="font-mono-code text-emerald-300">{settings.targetWpm} wpm</span>
            </div>
            <input
              type="range"
              min={8}
              max={35}
              step={1}
              value={settings.targetWpm}
              onChange={(e) => onUpdateSettings({ targetWpm: Number(e.target.value) })}
              className="w-full accent-emerald-400"
            />
          </label>

          {/* Audio Tone Hz & Volume */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">{t.settings.toneFreq}</span>
                <span className="font-mono-code text-slate-300">{settings.toneHz} Hz</span>
              </div>
              <input
                type="range"
                min={400}
                max={900}
                step={25}
                value={settings.toneHz}
                onChange={(e) => onUpdateSettings({ toneHz: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-300">{t.settings.volume}</span>
                <span className="font-mono-code text-slate-300">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.volume * 100)}
                onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) / 100 })}
                className="w-full accent-sky-400"
              />
            </label>
          </div>

          {/* Daily Goal */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300">{t.settings.dailyGoal}</span>
              <span className="font-mono-code text-slate-300">
                {settings.dailyGoalMinutes} {t.metrics.minutes}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={settings.dailyGoalMinutes}
              onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Number(e.target.value) })}
              className="w-full accent-emerald-400"
            />
          </label>

          {/* Danger / Reset */}
          <div className="border-t border-white/8 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">{t.settings.resetSection}</span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  {t.settings.resetAction}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
                  >
                    {t.settings.resetConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-white/12 px-3 py-1.5 text-xs text-slate-300 hover:bg-[#2b2e35]"
                  >
                    {t.settings.resetCancel}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-white/8 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {t.settings.close}
          </button>
        </div>
      </div>
    </div>
  );
}
