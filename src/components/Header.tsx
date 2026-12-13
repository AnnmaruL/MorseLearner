import { SlidersHorizontal } from 'lucide-react';
import type { Translations } from '../lib/i18n';

export type ActiveTab = 'practice' | 'stats' | 'guide';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  t: Translations;
}

export function Header({ activeTab, onSelectTab, onOpenSettings, t }: HeaderProps) {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'practice', label: t.nav.practice },
    { id: 'stats', label: t.nav.statistics },
    { id: 'guide', label: t.nav.guide },
  ];

  return (
    <header className="w-full border-b border-white/8 bg-[#1e2024]">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 py-3">
        <button
          type="button"
          onClick={() => onSelectTab('practice')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
        >
          MorseKeybr
        </button>

        <nav className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded ${
                  isActive
                    ? 'text-slate-100 after:absolute after:inset-x-0 after:-bottom-[13px] after:h-[2px] after:bg-sky-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#2a2d33] px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs font-medium text-slate-100 hover:bg-[#343840] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>{t.nav.settings}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
