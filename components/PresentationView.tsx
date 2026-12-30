'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  AlertTriangle,
  FlaskConical,
  Pill,
  CalendarClock,
  Share2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Stethoscope,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  BookOpen,
  MessageSquareText,
  Pencil,
  CheckCircle2,
  Clock,
  Circle,
  RotateCcw,
  ExternalLink,
  ClipboardList,
  Layers,
  Hash,
} from 'lucide-react';
import { Document } from '@/lib/types';
import { parsePresentation, extractDosePills } from '@/lib/presentationParser';
import {
  classifySpecialty,
  getSpecialtyMeta,
  MasteryStatus,
  getMasteryStatus,
  setMasteryStatus,
  getMasteryDotClass,
  getMasteryLabel,
  stripEmojis,
} from '@/lib/clinicalTaxonomy';
import { SpecialtyIconBox } from './SpecialtyIcon';
import { AktPearlsCard } from './AktPearlsCard';
import { useClinicalTools } from './ClinicalToolsContext';

interface PresentationViewProps {
  document: Document;
  initialMode?: 'clinic' | 'akt';
  onOpenEditor: () => void;
}

function CopyButton({
  text,
  label = 'Copy',
  className = '',
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = window.document.createElement('textarea');
      ta.value = text;
      window.document.body.appendChild(ta);
      ta.select();
      window.document.execCommand('copy');
      window.document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs font-semibold border transition flex-shrink-0 ${
        copied
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          Copied
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          {label}
        </>
      )}
    </button>
  );
}

function AccordionCard({
  title,
  subtitle,
  icon: Icon,
  defaultOpen = false,
  badge,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultOpen?: boolean;
  badge?: string | number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 sm:px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
        aria-expanded={open}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 inline-flex items-center justify-center flex-shrink-0">
            <Icon className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[15.5px] font-semibold text-slate-900 dark:text-white truncate">
                {title}
              </h3>
              {badge !== undefined && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <span className="text-slate-400 flex-shrink-0">
          {open ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </span>
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          {children}
        </div>
      )}
    </section>
  );
}

function DosePills({ doses }: { doses: string[] }) {
  if (!doses || doses.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {doses.map((dose) => (
        <span
          key={dose}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[12px] font-bold bg-teal-50 text-[#0F766E] border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800"
        >
          <Pill className="w-3 h-3" />
          {dose}
        </span>
      ))}
    </div>
  );
}

export function PresentationView({
  document: doc,
  initialMode = 'clinic',
  onOpenEditor,
}: PresentationViewProps) {
  const [mode, setMode] = useState<'clinic' | 'akt'>(initialMode);
  const [mastery, setMastery] = useState<MasteryStatus>('not_started');
  const [activePracticeTab, setActivePracticeTab] = useState<'flashcards' | 'mcq'>(
    'flashcards'
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [passmedCopied, setPassmedCopied] = useState(false);

  const {
    openEvidence,
    openInteractions,
    openAccurx,
    openPatientExplainer,
    setActiveDocContext,
  } = useClinicalTools();

  const parsed = useMemo(
    () => parsePresentation(doc.title || 'Presentation', doc.content || []),
    [doc.title, doc.content]
  );

  const specialtyId = useMemo(() => classifySpecialty(doc.title || ''), [doc.title]);
  const specialtyMeta = getSpecialtyMeta(specialtyId);

  useEffect(() => {
    setMastery(getMasteryStatus(doc.id));
    setActiveDocContext({
      id: doc.id,
      title: stripEmojis(doc.title),
      contentMarkdown: [
        ...parsed.history,
        ...parsed.investigations,
        ...parsed.plan,
        ...parsed.referral,
      ]
        .slice(0, 12)
        .join('\n'),
    });
  }, [doc.id, doc.title, parsed, setActiveDocContext]);

  const handleSetMastery = (status: MasteryStatus) => {
    setMastery(status);
    setMasteryStatus(doc.id, status);
  };

  const handlePracticePassmed = async () => {
    try {
      await navigator.clipboard.writeText(parsed.title);
    } catch {
      const ta = window.document.createElement('textarea');
      ta.value = parsed.title;
      window.document.body.appendChild(ta);
      ta.select();
      window.document.execCommand('copy');
      window.document.body.removeChild(ta);
    }
    setPassmedCopied(true);
    window.open('https://www.passmedicine.com/', '_blank', 'noopener,noreferrer');
    setTimeout(() => setPassmedCopied(false), 2200);
  };

  const currentFlashcard = parsed.flashcards[cardIndex];

  const handleNextCard = () => {
    setIsFlipped(false);
    setCardIndex((i) => (i + 1) % Math.max(1, parsed.flashcards.length));
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setCardIndex(
      (i) => (i - 1 + Math.max(1, parsed.flashcards.length)) % Math.max(1, parsed.flashcards.length)
    );
  };

  // Fallback patient advice snippet built from safety-netting if no Accurx preset matches directly
  const fallbackAdviceSnippet = useMemo(() => {
    if (parsed.safetyNetting.length === 0 && parsed.followUp.length === 0) return null;
    const lines = [
      `Summary & advice for ${parsed.title}:`,
      ...parsed.followUp.slice(0, 1),
      ...parsed.safetyNetting.slice(0, 2),
      'If symptoms worsen or you feel acutely unwell, please contact the surgery urgently, call NHS 111, or call 999 in an emergency.',
    ];
    return lines.join('\n');
  }, [parsed]);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Sticky Dual-Mode Header Bar */}
      <div className="sticky top-14 z-20 -mx-3 px-3 sm:-mx-6 sm:px-6 py-2.5 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-lg text-[13.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Presentations</span>
        </Link>

        {/* Segmented Toggle: Clinic Mode | AKT Mode */}
        <div
          className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          role="tablist"
          aria-label="Presentation view mode"
        >
          <button
            role="tab"
            aria-selected={mode === 'clinic'}
            onClick={() => setMode('clinic')}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[36px] rounded-lg text-[13.5px] font-semibold transition ${
              mode === 'clinic'
                ? 'bg-white dark:bg-[#131C2E] text-[#0F766E] dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Clinic Mode</span>
          </button>
          <button
            role="tab"
            aria-selected={mode === 'akt'}
            onClick={() => setMode('akt')}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[36px] rounded-lg text-[13.5px] font-semibold transition ${
              mode === 'akt'
                ? 'bg-white dark:bg-[#131C2E] text-[#0F766E] dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>AKT Mode</span>
          </button>
        </div>

        {/* Edit / Notes toggle */}
        <button
          onClick={onOpenEditor}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C2E] text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300 transition"
          title="Edit notes, add conference pearls, or manage PDFs"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Edit</span>
        </button>
      </div>

      {/* Title Card */}
      <header className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <SpecialtyIconBox specialtyId={specialtyId} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2 mb-1.5">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${specialtyMeta.badgeClass}`}
              >
                {specialtyMeta.label}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <span className={`w-2 h-2 rounded-full ring-2 ${getMasteryDotClass(mastery)}`} />
                {getMasteryLabel(mastery)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                NICE CKS / RCGP Aligned
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
              {parsed.title}
            </h1>
          </div>
        </div>

        {/* Compact Contextual Tool Triggers */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <button
            onClick={openEvidence}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Ask Clinical Evidence
          </button>
          <button
            onClick={openInteractions}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300 transition"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Drug Interactions
          </button>
          <button
            onClick={openAccurx}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300 transition"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            Accurx Library
          </button>
          <button
            onClick={openPatientExplainer}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-300 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Patient Explainer
          </button>
        </div>
      </header>

      {/* PINNED RED FLAGS / 2WW ALERT CARD (BOTH MODES) */}
      {parsed.redFlags.length > 0 && (
        <section
          className="bg-red-50 dark:bg-red-950/35 border border-red-200/80 dark:border-red-900/60 border-l-4 border-l-red-500 rounded-xl p-4 sm:p-5 shadow-sm"
          aria-label="Red Flags and 2WW Criteria"
        >
          <div className="flex items-center gap-2 mb-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <h2 className="text-[14.5px] font-bold text-red-900 dark:text-red-200 tracking-tight">
              Red Flags &amp; 2WW / Not to Miss
            </h2>
          </div>
          <ul className="space-y-1.5 text-[14.5px] leading-relaxed text-red-950/90 dark:text-red-100/90">
            {parsed.redFlags.map((flag, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-2.5 flex-shrink-0" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* =================================================== */}
      {/* CLINIC MODE                                         */}
      {/* =================================================== */}
      {mode === 'clinic' && (
        <div className="space-y-4">
          {/* 4-Box Quick-Glance Strip */}
          <section
            aria-label="Quick-glance summary"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                First-Line Test
              </div>
              <p className="text-[13.5px] font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {parsed.quickGlance.firstLineTest}
              </p>
            </div>

            <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Pill className="w-3.5 h-3.5 text-[#0F766E] dark:text-teal-400" />
                First-Line Rx
              </div>
              {parsed.quickGlance.firstLineDose && (
                <div className="mb-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-bold bg-teal-50 text-[#0F766E] border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800">
                    {parsed.quickGlance.firstLineDose}
                  </span>
                </div>
              )}
              <p className="text-[13.5px] font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {parsed.quickGlance.firstLineRx}
              </p>
            </div>

            <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Follow-Up
              </div>
              <p className="text-[13.5px] font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {parsed.quickGlance.followUp}
              </p>
            </div>

            <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Share2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Refer Threshold
              </div>
              <p className="text-[13.5px] font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {parsed.quickGlance.referThreshold}
              </p>
            </div>
          </section>

          {/* Collapsible Accordion: Assessment */}
          <AccordionCard
            title="Assessment"
            subtitle="History, examination, investigations & differentials"
            icon={ClipboardList}
            defaultOpen={true}
            badge={
              parsed.history.length +
              parsed.examination.length +
              parsed.investigations.length +
              parsed.differentials.length
            }
          >
            <div className="space-y-4 pt-1">
              {parsed.history.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-2">
                    History
                  </h4>
                  <ul className="space-y-2 text-[15px] text-slate-800 dark:text-slate-200">
                    {parsed.history.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400 mt-2.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsed.examination.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-2">
                    Examination
                  </h4>
                  <ul className="space-y-2 text-[15px] text-slate-800 dark:text-slate-200">
                    {parsed.examination.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-2.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsed.investigations.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-2">
                    Investigations
                  </h4>
                  <ul className="space-y-2 text-[15px] text-slate-800 dark:text-slate-200">
                    {parsed.investigations.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsed.differentials.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-2">
                    Differentials
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {parsed.differentials.map((ddx, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-lg text-[13.5px] bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      >
                        {ddx}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </AccordionCard>

          {/* Collapsible Accordion: Management Stepper (Step 1 -> Step 2 -> Step 3) */}
          <AccordionCard
            title="Management"
            subtitle="Stepwise primary care plan with UK dosing pills"
            icon={Layers}
            defaultOpen={true}
            badge={parsed.managementSteps.length}
          >
            <div className="pt-2">
              {parsed.managementSteps.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No structured management steps found yet. Tap Edit to add content.
                </p>
              ) : (
                <ol className="relative space-y-0">
                  {parsed.managementSteps.map((s, idx) => {
                    const isLast = idx === parsed.managementSteps.length - 1;
                    return (
                      <li key={s.step} className="relative pl-11 pb-5 last:pb-1">
                        {!isLast && (
                          <span
                            className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-teal-200 dark:bg-teal-900"
                            aria-hidden="true"
                          />
                        )}
                        <span className="absolute left-0 top-0.5 w-8 h-8 rounded-full bg-[#0F766E] dark:bg-teal-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center shadow-xs">
                          {s.step}
                        </span>
                        <div className="bg-slate-50/80 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-700/70 p-3.5">
                          <div className="text-[11.5px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-1">
                            Step {s.step} · {s.label}
                          </div>
                          <p className="text-[15px] text-slate-800 dark:text-slate-100 leading-relaxed">
                            {s.text}
                          </p>
                          <DosePills doses={s.doses} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </AccordionCard>

          {/* Collapsible Accordion: Prescribing */}
          {parsed.prescribing.length > 0 && (
            <AccordionCard
              title="Prescribing"
              subtitle="BNF / BNFc doses, formulations & cautions"
              icon={Pill}
              defaultOpen={false}
              badge={parsed.prescribing.length}
            >
              <div className="space-y-2.5 pt-1">
                {parsed.prescribing.map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60"
                  >
                    <p className="text-[14.5px] text-slate-800 dark:text-slate-100 leading-relaxed">
                      {item}
                    </p>
                    <DosePills doses={extractDosePills(item)} />
                  </div>
                ))}
                <button
                  onClick={openInteractions}
                  className="inline-flex items-center gap-2 px-3.5 min-h-[42px] rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0F766E] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/50 transition"
                >
                  <FlaskConical className="w-4 h-4" />
                  Check drug interactions in Stockley&apos;s / BNF
                </button>
              </div>
            </AccordionCard>
          )}

          {/* Safety-Netting & Follow-Up */}
          {(parsed.safetyNetting.length > 0 || parsed.followUp.length > 0) && (
            <AccordionCard
              title="Safety-Netting & Follow-Up"
              subtitle="Worsening triggers, review timeframes & documentation"
              icon={ShieldAlert}
              defaultOpen={false}
            >
              <div className="space-y-4 pt-1">
                {parsed.safetyNetting.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Safety-Netting
                    </h4>
                    <ul className="space-y-2 text-[15px] text-slate-800 dark:text-slate-200">
                      {parsed.safetyNetting.map((s, i) => (
                        <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2.5 flex-shrink-0" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {parsed.followUp.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Follow-Up
                    </h4>
                    <ul className="space-y-2 text-[15px] text-slate-800 dark:text-slate-200">
                      {parsed.followUp.map((f, i) => (
                        <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] mt-2.5 flex-shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AccordionCard>
          )}

          {/* When to Refer */}
          {parsed.referral.length > 0 && (
            <AccordionCard
              title="When to Refer"
              subtitle="Emergency, 2WW urgent & routine referral criteria"
              icon={Share2}
              defaultOpen={false}
              badge={parsed.referral.length}
            >
              <ul className="space-y-2 pt-1 text-[15px] text-slate-800 dark:text-slate-200">
                {parsed.referral.map((r, i) => (
                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2.5 flex-shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </AccordionCard>
          )}

          {/* Preserved Conference Pearls & Custom Subheadings */}
          {parsed.customSections.length > 0 && (
            <AccordionCard
              title="Clinical Pearls & Custom Notes"
              subtitle={parsed.customSections.map((c) => c.heading).join(' · ')}
              icon={Sparkles}
              defaultOpen={true}
              badge={parsed.customSections.reduce((a, b) => a + b.items.length, 0)}
            >
              <div className="space-y-4 pt-1">
                {parsed.customSections.map((cs, i) => (
                  <div key={i} className={i > 0 ? 'pt-3 border-t border-slate-100 dark:border-slate-800' : ''}>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-teal-400 mb-2">
                      {cs.heading}
                    </h4>
                    <ul className="space-y-2 text-[14.5px] text-slate-800 dark:text-slate-200">
                      {cs.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </AccordionCard>
          )}

          {/* 1-Tap Copy Accurx SMS / Patient Advice Snippets */}
          {(parsed.matchingAccurx.length > 0 || fallbackAdviceSnippet) && (
            <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquareText className="w-5 h-5 text-[#0F766E] dark:text-teal-400" />
                  <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white">
                    Accurx SMS &amp; Patient Advice
                  </h2>
                </div>
                <button
                  onClick={openAccurx}
                  className="text-xs font-medium text-[#0F766E] dark:text-teal-400 hover:underline"
                >
                  Browse all
                </button>
              </div>

              <div className="space-y-2.5">
                {parsed.matchingAccurx.map((snip) => (
                  <div
                    key={snip.id}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                          {snip.title}
                        </div>
                        {snip.pilTitle && (
                          <a
                            href={snip.pilUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#0F766E] dark:text-teal-400 hover:underline mt-0.5"
                          >
                            {snip.pilTitle}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <CopyButton text={`${snip.smsTemplate}\n${snip.pilUrl}`} label="Copy SMS" />
                    </div>
                    <p className="text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {snip.smsTemplate}
                    </p>
                  </div>
                ))}

                {parsed.matchingAccurx.length === 0 && fallbackAdviceSnippet && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                        Safety-netting summary snippet
                      </div>
                      <CopyButton text={fallbackAdviceSnippet} label="Copy" />
                    </div>
                    <p className="text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {fallbackAdviceSnippet}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* =================================================== */}
      {/* AKT MODE                                            */}
      {/* =================================================== */}
      {mode === 'akt' && (
        <div className="space-y-4">
          {/* Personal Mastery Status Toggle */}
          <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                Personal AKT Mastery Status
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Saved automatically to your revision dashboard
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-full sm:w-auto">
                {(
                  [
                    { id: 'not_started', label: 'Not started', icon: Circle, active: 'bg-white dark:bg-[#131C2E] text-slate-900 dark:text-white shadow-sm' },
                    { id: 'reviewing', label: 'Reviewing', icon: Clock, active: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shadow-sm border border-amber-200/80 dark:border-amber-800' },
                    { id: 'confident', label: 'Confident', icon: CheckCircle2, active: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 shadow-sm border border-emerald-200/80 dark:border-emerald-800' },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = mastery === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSetMastery(opt.id)}
                      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg text-xs font-semibold transition ${
                        active
                          ? opt.active
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handlePracticePassmed}
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[42px] rounded-xl bg-teal-50/90 hover:bg-teal-100/90 dark:bg-teal-950/50 dark:hover:bg-teal-900/50 text-[#0F766E] dark:text-teal-300 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
                title={`Copy "${parsed.title}" to clipboard and open Passmedicine`}
              >
                {passmedCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied — opening
                  </>
                ) : (
                  <>
                    <BookOpen className="w-3.5 h-3.5" />
                    Practice on Passmed
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Personal AKT Pearls & Weak Spots (Private Supabase Mistake Log) */}
          <AktPearlsCard documentId={doc.id} documentTitle={parsed.title} />

          {/* Amber Contraindications & Monitoring Traps Box */}
          {parsed.traps.length > 0 && (
            <section
              className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 border-l-4 border-l-amber-500 rounded-xl p-4 sm:p-5 shadow-sm"
              aria-label="Contraindications and monitoring traps"
            >
              <div className="flex items-center gap-2 mb-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 flex-shrink-0" />
                <h2 className="text-[14.5px] font-bold text-amber-900 dark:text-amber-200">
                  Contraindications, Cautions &amp; Monitoring Traps
                </h2>
              </div>
              <ul className="space-y-2 text-[14.5px] leading-relaxed text-amber-950/90 dark:text-amber-100/90">
                {parsed.traps.map((t, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2.5 flex-shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* High-Yield Exam Pearls */}
          <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#0F766E] dark:text-teal-400" />
              <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white">
                High-Yield Exam Pearls
              </h2>
            </div>
            <ul className="space-y-2.5 text-[15px] text-slate-800 dark:text-slate-200">
              {(parsed.aktPearls.length > 0 ? parsed.aktPearls : parsed.history.slice(0, 3)).map(
                (p, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-700/60 leading-relaxed"
                  >
                    {p}
                  </li>
                )
              )}
            </ul>
          </section>

          {/* Key Cut-Offs & Numbers */}
          {parsed.keyCutOffs.length > 0 && (
            <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Hash className="w-5 h-5 text-[#0F766E] dark:text-teal-400" />
                <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white">
                  Key Cut-Offs &amp; Numbers
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {parsed.keyCutOffs.map((k, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-700/60"
                  >
                    <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-teal-50 text-[#0F766E] border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800 whitespace-nowrap flex-shrink-0">
                      {k.value}
                    </span>
                    <span className="text-[13px] text-slate-700 dark:text-slate-300 leading-snug">
                      {k.context}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Flashcards / Mini-MCQ Tab */}
          {(parsed.flashcards.length > 0 || parsed.mcqs.length > 0) && (
            <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white">
                  Active Recall
                </h2>
                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setActivePracticeTab('flashcards')}
                    className={`px-3 min-h-[34px] rounded-md text-xs font-semibold transition ${
                      activePracticeTab === 'flashcards'
                        ? 'bg-white dark:bg-[#131C2E] text-[#0F766E] dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Flashcards ({parsed.flashcards.length})
                  </button>
                  <button
                    onClick={() => setActivePracticeTab('mcq')}
                    className={`px-3 min-h-[34px] rounded-md text-xs font-semibold transition ${
                      activePracticeTab === 'mcq'
                        ? 'bg-white dark:bg-[#131C2E] text-[#0F766E] dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Mini-MCQ ({parsed.mcqs.length})
                  </button>
                </div>
              </div>

              {activePracticeTab === 'flashcards' && currentFlashcard && (
                <div className="space-y-3">
                  <button
                    onClick={() => setIsFlipped((f) => !f)}
                    className="w-full min-h-[180px] rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-[#0F766E]/60 bg-slate-50/70 dark:bg-slate-800/40 p-6 text-left transition flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {currentFlashcard.tag}
                      </span>
                      <span className="text-xs text-slate-500">
                        Card {cardIndex + 1} / {parsed.flashcards.length}
                      </span>
                    </div>

                    <div className="text-[15.5px] text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line font-medium">
                      {isFlipped ? currentFlashcard.back : currentFlashcard.front}
                    </div>

                    <div className="text-xs font-medium text-[#0F766E] dark:text-teal-400 inline-flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isFlipped ? 'Tap to show question' : 'Tap to reveal answer'}
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={handlePrevCard}
                      className="px-4 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                      Previous
                    </button>
                    <button
                      onClick={handleNextCard}
                      className="px-4 min-h-[42px] rounded-xl bg-[#0F766E] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-semibold hover:bg-[#115E59] dark:hover:bg-teal-400 transition"
                    >
                      Next card
                    </button>
                  </div>
                </div>
              )}

              {activePracticeTab === 'mcq' && (
                <div className="space-y-4">
                  {parsed.mcqs.map((q, qIdx) => {
                    const chosen = mcqAnswers[q.id];
                    const answered = chosen !== undefined;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"
                      >
                        <p className="text-[15px] font-semibold text-slate-900 dark:text-white leading-snug">
                          Q{qIdx + 1}. {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let cls =
                              'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#0F766E]';
                            if (answered) {
                              if (isCorrect) {
                                cls =
                                  'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-medium';
                              } else if (isSelected) {
                                cls =
                                  'bg-red-50 dark:bg-red-950/50 border-red-400 dark:border-red-700 text-red-900 dark:text-red-200';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                onClick={() =>
                                  setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                                className={`w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-lg border text-[14px] transition ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div className="text-[13.5px] p-3 rounded-lg bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-950 dark:text-teal-100 leading-relaxed">
                            <span className="font-semibold">
                              {chosen === q.correctIndex ? 'Correct. ' : 'Review: '}
                            </span>
                            {q.rationale}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
