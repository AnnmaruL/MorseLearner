import type { Translations } from '../lib/i18n';

interface GuideViewProps {
  t: Translations;
}

export function GuideView({ t }: GuideViewProps) {
  const unitBars = [1, 3, 1, 3, 7];

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-white" style={{ textWrap: 'balance' }}>
          {t.guide.title}
        </h1>
        <p className="text-sm text-slate-400">{t.guide.subtitle}</p>
      </header>

      {/* Keybr Adaptive Method Steps */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-white">{t.guide.methodTitle}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {t.guide.steps.map((step) => (
            <div
              key={step.title}
              className="rounded-xl border border-white/8 bg-[#1e2024] p-5 space-y-2"
            >
              <h3 className="text-sm font-semibold text-sky-300">{step.title}</h3>
              <p className="text-sm leading-relaxed text-slate-300">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PARIS Timing Proportions */}
      <section className="rounded-xl border border-white/8 bg-[#1e2024] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">{t.guide.timingTitle}</h2>
          <p className="text-xs text-slate-400 mt-1">{t.guide.timingSubtitle}</p>
        </div>

        <div className="space-y-3">
          {t.guide.timingItems.map((item, idx) => {
            const units = unitBars[idx] ?? 1;
            return (
              <div
                key={item.label}
                className="grid grid-cols-1 items-center gap-2 rounded-lg border border-white/6 bg-[#24272c] px-4 py-3 sm:grid-cols-[170px_210px_1fr]"
              >
                <span className="font-mono-code text-xs font-semibold text-white">
                  {item.label}
                </span>
                <div className="flex items-center gap-2.5">
                  <div className="flex gap-1" aria-hidden="true">
                    {Array.from({ length: units }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2.5 w-3 rounded-xs ${
                          idx <= 1 ? 'bg-sky-400' : 'bg-slate-500'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono-code text-[11px] text-slate-300 whitespace-nowrap">
                    {item.units}
                  </span>
                </div>
                <span className="text-xs text-slate-400">{item.detail}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Practice Shortcuts */}
      <section className="rounded-xl border border-white/8 bg-[#1e2024] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">{t.guide.controlsTitle}</h2>
        <div className="divide-y divide-white/6">
          {t.guide.controlsList.map((row) => (
            <div
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <kbd className="font-mono-code rounded border border-white/15 bg-[#2a2d34] px-2.5 py-1 font-semibold text-sky-200">
                {row.key}
              </kbd>
              <span className="text-slate-300">{row.action}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
