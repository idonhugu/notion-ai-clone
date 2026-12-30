'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Pill,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  AssessmentGridPanel,
  BranchingFlowchartPanel,
  PastelTone,
  PearlsStripPanel,
  SeverityMatrixPanel,
  StepwiseStaircasePanel,
  SummarySheetData,
  normalizeSummarySheet,
} from '@/lib/summarySheet';

const CITATION_REGEX =
  /(\[(?:NICE\s+[A-Z0-9–-]+|BNF(?:\s+for\s+Children)?|BAD|PCDS|RCOG|FSRH|UKHSA|SIGN|BTS(?:\/NICE\/SIGN)?|BSG|BASHH|BSR|ESC|RCGP|MHRA|Red\s+Whale(?:\s+GEMS)?|Personal\s*\/\s*Conference\s*Note|Conference\s*Pearl|[^[\]]{2,32}(?:\s+Conference|\s+Guidelines?))\])/g;

function citationPillClass(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('red whale')) {
    return 'bg-[#F8E1E7]/75 text-[#7A3446] border-[#EAC6D0] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]';
  }
  if (s.includes('personal') || s.includes('conference')) {
    return 'bg-[#EDE8F8] text-[#4E3F73] border-[#D8CEEE] dark:bg-[#2C263B] dark:text-[#DFD7F5] dark:border-[#463C5E]';
  }
  if (s.includes('ng12')) {
    return 'bg-[#FDF2F4] text-[#7A3446] border-[#F0D6DC] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]';
  }
  if (s.includes('bnf')) {
    return 'bg-[#E3F2EC] text-[#2B5446] border-[#CBE4DA] dark:bg-[#22332C] dark:text-[#98C7B4] dark:border-[#355246]';
  }
  return 'bg-[#F1F6F3] text-[#424D49] border-[#DCE7E2] dark:bg-[#222C28] dark:text-[#A3B3AC] dark:border-[#2F3D37]';
}

function CitedText({ text }: { text: string }) {
  if (!text || !text.includes('[')) return <>{text}</>;
  const parts = text.split(CITATION_REGEX);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 1 && part.startsWith('[') && part.endsWith(']')) {
          const label = part.slice(1, -1).trim();
          return (
            <span
              key={i}
              className={`inline-flex items-center px-1.5 py-0.2 rounded-full border text-[10px] font-medium leading-[1.4] whitespace-nowrap align-middle ml-1 ${citationPillClass(
                label
              )}`}
            >
              {label}
            </span>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

const TONE_MAP: Record<
  PastelTone,
  {
    bg: string;
    border: string;
    bar: string;
    text: string;
    pill: string;
  }
> = {
  sage: {
    bg: 'bg-[#E6F3EE]/70 dark:bg-[#22332C]/80',
    border: 'border-[#C4DDD3] dark:border-[#355246]',
    bar: 'bg-[#7FAF9B]',
    text: 'text-[#2B5446] dark:text-[#CBE6DA]',
    pill: 'bg-[#E6F3EE] text-[#2B5446] border-[#9EC4B4] dark:bg-[#294036] dark:text-[#CBE6DA] dark:border-[#416455]',
  },
  butter: {
    bg: 'bg-[#FDF3D7]/75 dark:bg-[#362F1E]/80',
    border: 'border-[#EBDBAD] dark:border-[#52462B]',
    bar: 'bg-[#C7A54F]',
    text: 'text-[#6E561C] dark:text-[#F5E5B8]',
    pill: 'bg-[#FDF3D7] text-[#6E561C] border-[#DEC47C] dark:bg-[#463C25] dark:text-[#F5E5B8] dark:border-[#6B5A33]',
  },
  blush: {
    bg: 'bg-[#FDF2F4] dark:bg-[#2E1E22]',
    border: 'border-[#F0D6DC] dark:border-[#4B2F37]',
    bar: 'bg-[#C97B92]',
    text: 'text-[#7A3446] dark:text-[#F4CFD9]',
    pill: 'bg-[#F8E1E7] text-[#7A3446] border-[#DDA8B7] dark:bg-[#442931] dark:text-[#F4CFD9] dark:border-[#6A404C]',
  },
  blue: {
    bg: 'bg-[#F0F7FC] dark:bg-[#1C2A35]',
    border: 'border-[#D4E6F3] dark:border-[#2E4454]',
    bar: 'bg-[#6EA4C9]',
    text: 'text-[#2B5472] dark:text-[#CFE6F7]',
    pill: 'bg-[#E0F0FA] text-[#2B5472] border-[#A6CBE3] dark:bg-[#243948] dark:text-[#CFE6F7] dark:border-[#3A5A70]',
  },
  lavender: {
    bg: 'bg-[#EDE8F8]/75 dark:bg-[#2C263B]/80',
    border: 'border-[#D8CEEE] dark:border-[#463C5E]',
    bar: 'bg-[#9482C4]',
    text: 'text-[#4E3F73] dark:text-[#DFD7F5]',
    pill: 'bg-[#EDE8F8] text-[#4E3F73] border-[#BEB0E0] dark:bg-[#38304C] dark:text-[#DFD7F5] dark:border-[#564974]',
  },
};

/* ----------------------------------------------------- */
/* 1. ASSESSMENT GRID PANEL                              */
/* ----------------------------------------------------- */
function AssessmentGridBlock({ panel }: { panel: AssessmentGridPanel }) {
  const cardCount = panel.cards.length;
  const gridCols =
    cardCount >= 5
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
      : cardCount === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : cardCount === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-3.5 sm:p-4 space-y-2.5">
      {panel.title && (
        <h3 className="font-display inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
          <ClipboardList className="w-3.5 h-3.5" strokeWidth={1.75} />
          {panel.title}
        </h3>
      )}

      <div className={`grid ${gridCols} gap-2.5`}>
        {panel.cards.map((card, i) => {
          const t = TONE_MAP[card.tone || (i % 2 === 0 ? 'sage' : 'blue')];
          return (
            <div
              key={i}
              className={`rounded-xl border ${t.border} ${t.bg} p-2.5 space-y-1.5`}
            >
              <div className={`font-display text-[11.5px] font-bold uppercase tracking-wide ${t.text}`}>
                {card.label}
              </div>
              <ul className="space-y-1 text-[12.5px] leading-snug text-[#2A3330] dark:text-[#E8EFEC]">
                {card.points.map((pt, j) => (
                  <li key={j} className="flex items-start gap-1.5">
                    <span className={`w-1 h-1 rounded-full ${t.bar} mt-[7px] shrink-0`} />
                    <span>
                      <CitedText text={pt} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Horizontal Examine-for strip + optional right-hand sage action pill */}
      {(panel.examine_for?.length || panel.action_pill) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#EDF3F0] dark:border-[#26312D]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#2B5472] dark:text-[#9FCBE8] mr-1">
              <Stethoscope className="w-3.5 h-3.5" strokeWidth={1.75} />
              Examine for:
            </span>
            {(panel.examine_for || []).map((ex, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md bg-[#F0F7FC] dark:bg-[#1C2A35] border border-[#D4E6F3] dark:border-[#2E4454] text-[12px] text-[#2A3330] dark:text-[#E2EFF8]"
              >
                <CitedText text={ex} />
              </span>
            ))}
          </div>

          {panel.action_pill && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E6F3EE] dark:bg-[#22332C] border border-[#7FAF9B] text-[11.5px] font-semibold text-[#2B5446] dark:text-[#CBE6DA] whitespace-nowrap self-start sm:self-auto shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              {panel.action_pill}
            </span>
          )}
        </div>
      )}
    </section>
  );
}

/* ----------------------------------------------------- */
/* 2. BRANCHING FLOWCHART PANEL                          */
/* ----------------------------------------------------- */
function BranchingFlowchartBlock({ panel }: { panel: BranchingFlowchartPanel }) {
  return (
    <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-3.5 sm:p-4 space-y-3">
      {panel.title && (
        <h3 className="font-display inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
          <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
          {panel.title}
        </h3>
      )}

      <div className="space-y-1.5">
        {panel.nodes.map((node, idx) => {
          const t = TONE_MAP[node.tone || 'sage'];
          const isLast = idx === panel.nodes.length - 1;
          return (
            <div key={node.id || idx}>
              <div className="flex items-stretch gap-2">
                {/* Main Node + Branch Split */}
                <div className={`flex-1 min-w-0 rounded-xl border ${t.border} ${t.bg} p-3 space-y-2`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-display text-[13.5px] font-bold ${t.text}`}>
                      {node.title}
                    </span>
                    {node.threshold && (
                      <span className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#141A18]/60 border border-[#DCE7E2] dark:border-[#2C3833] text-[11px] font-semibold text-[#2A3330] dark:text-[#CFE0D9]">
                        {node.threshold}
                      </span>
                    )}
                  </div>

                  {node.subtitle && (
                    <p className="text-[12.5px] text-[#2A3330] dark:text-[#E8EFEC] leading-snug">
                      <CitedText text={node.subtitle} />
                    </p>
                  )}

                  {node.branches && node.branches.length > 0 && (
                    <div
                      className={`grid gap-2 pt-1 ${
                        node.branches.length === 1
                          ? 'grid-cols-1'
                          : node.branches.length === 2
                          ? 'grid-cols-1 sm:grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-3'
                      }`}
                    >
                      {node.branches.map((br, bi) => {
                        const bt = TONE_MAP[br.tone || 'blue'];
                        return (
                          <div
                            key={bi}
                            className={`rounded-lg border ${bt.border} bg-white/90 dark:bg-[#141A18]/65 p-2 flex flex-col gap-0.5`}
                          >
                            <span className={`inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide ${bt.text}`}>
                              <ArrowRight className="w-3 h-3 shrink-0" strokeWidth={2} />
                              {br.label}
                            </span>
                            <span className="text-[12px] text-[#2A3330] dark:text-[#E8EFEC] leading-snug">
                              <CitedText text={br.detail} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Vertical Outcome Bar */}
                {node.outcome_bar && (() => {
                  const ot = TONE_MAP[node.outcome_bar.tone || 'sage'];
                  return (
                    <div
                      className={`hidden sm:flex w-8 shrink-0 rounded-xl border ${ot.border} ${ot.pill} items-center justify-center p-1`}
                    >
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        {node.outcome_bar.label}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {node.outcome_bar && (
                <div className="sm:hidden mt-1 flex justify-end">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${
                      TONE_MAP[node.outcome_bar.tone || 'sage'].pill
                    }`}
                  >
                    {node.outcome_bar.label}
                  </span>
                </div>
              )}

              {!isLast && (
                <div className="flex justify-center py-0.5 text-[#7FAF9B]">
                  <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ----------------------------------------------------- */
/* 3. STEPWISE STAIRCASE PANEL                           */
/* ----------------------------------------------------- */
function StepwiseStaircaseBlock({ panel }: { panel: StepwiseStaircasePanel }) {
  const cols =
    panel.steps.length >= 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : panel.steps.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-3.5 sm:p-4 space-y-3">
      {panel.title && (
        <h3 className="font-display inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
          {panel.title}
        </h3>
      )}

      <div className={`grid ${cols} gap-2.5 items-stretch`}>
        {panel.steps.map((s, idx) => {
          const t = TONE_MAP[s.tone || (idx === 0 ? 'sage' : idx === 1 ? 'blue' : idx === 2 ? 'butter' : 'blush')];
          const isLast = idx === panel.steps.length - 1;
          return (
            <div key={s.step} className="relative flex flex-col">
              <div
                className={`flex-1 rounded-xl border ${t.border} ${t.bg} p-3 flex flex-col gap-1.5`}
                style={{
                  marginTop: `${Math.min(idx, 3) * 0}px`,
                }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${t.pill}`}>
                    Step {s.step}
                  </span>
                  {s.badge && (
                    <span className="text-[10px] font-semibold text-[#5C6B66] dark:text-[#A3B3AC] truncate">
                      {s.badge}
                    </span>
                  )}
                </div>

                <div className={`font-display text-[13px] font-bold leading-snug ${t.text}`}>
                  {s.label}
                </div>

                <p className="text-[12.5px] text-[#2A3330] dark:text-[#E8EFEC] leading-snug flex-1">
                  <CitedText text={s.action} />
                </p>

                {s.doses && s.doses.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {s.doses.map((d, di) => (
                      <span
                        key={di}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/90 dark:bg-[#141A18]/70 border border-[#DCE7E2] dark:border-[#2C3833] text-[10.5px] font-semibold text-[#2B5446] dark:text-[#98C7B4]"
                      >
                        <Pill className="w-2.5 h-2.5 shrink-0" strokeWidth={1.75} />
                        {d}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {!isLast && (
                <ArrowRight
                  className="hidden lg:block w-3.5 h-3.5 text-[#7FAF9B] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10"
                  strokeWidth={2.25}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Optional Parallel Pathway Fork */}
      {panel.fork && panel.fork.paths.length > 0 && (
        <div className="pt-2 border-t border-[#EDF3F0] dark:border-[#26312D] space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B66] dark:text-[#8E9F98]">
            {panel.fork.title}
          </div>
          <div
            className={`grid gap-2 ${
              panel.fork.paths.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {panel.fork.paths.map((p, pi) => {
              const pt = TONE_MAP[p.tone || (pi === 0 ? 'lavender' : 'butter')];
              return (
                <div key={pi} className={`rounded-xl border ${pt.border} ${pt.bg} p-2.5 space-y-1`}>
                  <div className={`font-display text-[12px] font-bold ${pt.text}`}>{p.label}</div>
                  <ul className="space-y-0.5 text-[12px] text-[#2A3330] dark:text-[#E8EFEC] leading-snug">
                    {p.items.map((item, ii) => (
                      <li key={ii} className="flex items-start gap-1.5">
                        <span className={`w-1 h-1 rounded-full ${pt.bar} mt-[6px] shrink-0`} />
                        <span>
                          <CitedText text={item} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

/* ----------------------------------------------------- */
/* 4. SEVERITY MATRIX PANEL (3-COL TRAFFIC LIGHT)        */
/* ----------------------------------------------------- */
function SeverityMatrixBlock({ panel }: { panel: SeverityMatrixPanel }) {
  const tierTone: Record<'mild' | 'severe' | 'urgent', PastelTone> = {
    mild: 'sage',
    severe: 'butter',
    urgent: 'blush',
  };

  return (
    <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-3.5 sm:p-4 space-y-2.5">
      {panel.title && (
        <h3 className="font-display inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
          {panel.title}
        </h3>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {panel.columns.map((col, idx) => {
          const t = TONE_MAP[tierTone[col.tier] || 'sage'];
          return (
            <div
              key={idx}
              className={`rounded-xl border ${t.border} ${t.bg} border-t-[3px] overflow-hidden flex flex-col`}
              style={{
                borderTopColor:
                  col.tier === 'mild'
                    ? '#7FAF9B'
                    : col.tier === 'severe'
                    ? '#C7A54F'
                    : '#C97B92',
              }}
            >
              <div className={`px-3 py-2 font-display text-[13px] font-bold border-b ${t.border} ${t.text}`}>
                {col.label}
              </div>

              <div className="p-3 space-y-2.5 text-[12px] text-[#2A3330] dark:text-[#E8EFEC] flex-1">
                {col.criteria.length > 0 && (
                  <div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${t.text}`}>
                      Criteria / Thresholds
                    </div>
                    <ul className="space-y-0.5 leading-snug">
                      {col.criteria.map((c, ci) => (
                        <li key={ci} className="flex items-start gap-1.5">
                          <span className={`w-1 h-1 rounded-full ${t.bar} mt-[6px] shrink-0`} />
                          <span>
                            <CitedText text={c} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {col.observations && col.observations.length > 0 && (
                  <div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${t.text}`}>
                      Observations
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {col.observations.map((o, oi) => (
                        <span
                          key={oi}
                          className="px-1.5 py-0.5 rounded bg-white/85 dark:bg-[#141A18]/60 border border-[#DCE7E2] dark:border-[#2C3833] text-[11px] font-medium"
                        >
                          {o}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {col.management.length > 0 && (
                  <div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${t.text}`}>
                      Immediate Action
                    </div>
                    <ul className="space-y-0.5 leading-snug">
                      {col.management.map((m, mi) => (
                        <li key={mi} className="flex items-start gap-1.5">
                          <span className={`w-1 h-1 rounded-full ${t.bar} mt-[6px] shrink-0`} />
                          <span>
                            <CitedText text={m} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ----------------------------------------------------- */
/* 5. PEARLS STRIP PANEL                                 */
/* ----------------------------------------------------- */
function PearlsStripBlock({ panel }: { panel: PearlsStripPanel }) {
  const sections = [
    panel.special_groups?.length
      ? {
          key: 'special',
          title: 'Special Groups & Cautions',
          icon: Users,
          tone: TONE_MAP.butter,
          items: panel.special_groups,
        }
      : null,
    panel.red_flags?.length
      ? {
          key: 'red',
          title: 'Red Flags & 2WW',
          icon: AlertTriangle,
          tone: TONE_MAP.blush,
          items: panel.red_flags,
        }
      : null,
    panel.pearls?.length
      ? {
          key: 'pearls',
          title: 'Safety-Netting & Pearls',
          icon: ShieldAlert,
          tone: TONE_MAP.blue,
          items: panel.pearls,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    title: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    tone: (typeof TONE_MAP)[PastelTone];
    items: string[];
  }>;

  if (sections.length === 0) return null;

  return (
    <section
      className={`grid gap-2.5 ${
        sections.length === 1
          ? 'grid-cols-1'
          : sections.length === 2
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 md:grid-cols-3'
      }`}
    >
      {sections.map((sec) => {
        const Icon = sec.icon;
        return (
          <div
            key={sec.key}
            className={`rounded-2xl border ${sec.tone.border} ${sec.tone.bg} border-l-[3px] p-3.5 space-y-1.5`}
            style={{
              borderLeftColor:
                sec.key === 'special'
                  ? '#C7A54F'
                  : sec.key === 'red'
                  ? '#C97B92'
                  : '#6EA4C9',
            }}
          >
            <h4 className={`font-display inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${sec.tone.text}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              {sec.title}
            </h4>
            <ul className="space-y-1 text-[12.5px] leading-snug text-[#2A3330] dark:text-[#E8EFEC]">
              {sec.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className={`w-1 h-1 rounded-full ${sec.tone.bar} mt-[7px] shrink-0`} />
                  <span>
                    <CitedText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

/* ----------------------------------------------------- */
/* MAIN REUSABLE DYNAMIC SUMMARY SHEET ENGINE            */
/* ----------------------------------------------------- */
export function SummarySheet({ data }: { data: SummarySheetData }) {
  const sheet = normalizeSummarySheet(data);

  return (
    <article className="space-y-3 print:space-y-2.5 text-[#2A3330] dark:text-[#E8EFEC]">
      {/* Compact Print-Friendly Header Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div>
          {sheet.title && (
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#2A3330] dark:text-[#E8EFEC] leading-tight">
              {sheet.title}
            </h2>
          )}
          {sheet.subtitle && (
            <p className="text-[12.5px] text-[#5C6B66] dark:text-[#8E9F98] mt-0.5">
              {sheet.subtitle}
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[11.5px] font-semibold text-[#2B5446] dark:text-[#CBE6DA]">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>{sheet.guideline_tag}</span>
        </span>
      </div>

      {/* Render Dynamic Panels */}
      {sheet.panels.map((panel, idx) => {
        switch (panel.type) {
          case 'assessment_grid':
            return <AssessmentGridBlock key={idx} panel={panel} />;
          case 'branching_flowchart':
            return <BranchingFlowchartBlock key={idx} panel={panel} />;
          case 'stepwise_staircase':
            return <StepwiseStaircaseBlock key={idx} panel={panel} />;
          case 'severity_matrix':
            return <SeverityMatrixBlock key={idx} panel={panel} />;
          case 'pearls_strip':
            return <PearlsStripBlock key={idx} panel={panel} />;
          default:
            return null;
        }
      })}

      {/* Quiet Compact Sources Footer */}
      {sheet.sources.length > 0 && (
        <footer className="pt-2.5 border-t border-[#E4EDE8] dark:border-[#2A3631]">
          <div className="flex items-start gap-2 text-[11.5px] text-[#5C6B66] dark:text-[#8E9F98] leading-relaxed">
            <BookMarked className="w-3.5 h-3.5 mt-0.5 text-[#7FAF9B] shrink-0" strokeWidth={1.75} />
            <span>Sources: {sheet.sources.join(' · ')}</span>
          </div>
        </footer>
      )}
    </article>
  );
}
