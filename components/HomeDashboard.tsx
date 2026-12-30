'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  BookOpen,
  FlaskConical,
  TestTubes,
  FileText,
  Camera,
  MessageSquareText,
  Users,
  X,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';
import { Document } from '@/lib/types';
import {
  GP_HUB_ID,
  SPECIALTIES,
  SpecialtyId,
  classifySpecialty,
  getSpecialtyMeta,
  matchesPresentationSearch,
  stripEmojis,
  MasteryStatus,
  getAllMasteryMap,
  getMasteryDotClass,
  getMasteryLabel,
} from '@/lib/clinicalTaxonomy';
import { SpecialtyGlyph } from './SpecialtyIcon';
import { QuickExternalLinksStrip } from './QuickExternalLinks';
import { useClinicalTools } from './ClinicalToolsContext';

interface HomeDashboardProps {
  documents: Document[];
  loading?: boolean;
}

const QUICK_ABBRS = ['HTN', 'GORD', 'PMR', 'UTI', '2WW', 'AF', 'COPD', 'CKD'];

export function HomeDashboard({ documents, loading = false }: HomeDashboardProps) {
  const [query, setQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<SpecialtyId>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus>('all');
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>({});

  const {
    openEvidence,
    openInteractions,
    openPathology,
    openPdfGuideline,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
  } = useClinicalTools();

  useEffect(() => {
    setMasteryMap(getAllMasteryMap());
    const onUpdate = () => setMasteryMap(getAllMasteryMap());
    window.addEventListener('gp:mastery_updated', onUpdate);
    return () => window.removeEventListener('gp:mastery_updated', onUpdate);
  }, []);

  const presentations = useMemo(() => {
    return documents
      .filter((d) => !d.is_archived && d.parent_id === GP_HUB_ID)
      .map((d) => {
        const cleanTitle = stripEmojis(d.title || 'Untitled');
        const specialtyId = classifySpecialty(d.title || '');
        const meta = getSpecialtyMeta(specialtyId);
        return {
          id: d.id,
          title: cleanTitle,
          rawTitle: d.title,
          specialtyId,
          specialtyMeta: meta,
          updatedAt: d.updated_at,
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [documents]);

  const specialtyCounts = useMemo(() => {
    const counts: Record<string, number> = { all: presentations.length };
    for (const p of presentations) {
      counts[p.specialtyId] = (counts[p.specialtyId] || 0) + 1;
    }
    return counts;
  }, [presentations]);

  const filteredPresentations = useMemo(() => {
    return presentations.filter((p) => {
      if (selectedSpecialty !== 'all' && p.specialtyId !== selectedSpecialty) {
        return false;
      }
      const st: MasteryStatus = masteryMap[p.id] || 'not_started';
      if (masteryFilter !== 'all' && st !== masteryFilter) {
        return false;
      }
      if (!matchesPresentationSearch(p.title, p.specialtyMeta.label, query)) {
        return false;
      }
      return true;
    });
  }, [presentations, selectedSpecialty, masteryFilter, query, masteryMap]);

  const masteryCounts = useMemo(() => {
    let confident = 0;
    let reviewing = 0;
    for (const p of presentations) {
      const s = masteryMap[p.id];
      if (s === 'confident') confident++;
      else if (s === 'reviewing') reviewing++;
    }
    return {
      confident,
      reviewing,
      notStarted: Math.max(0, presentations.length - confident - reviewing),
    };
  }, [presentations, masteryMap]);

  const pinnedTools = [
    {
      id: 'evidence',
      short: 'Evidence',
      icon: BookOpen,
      tint: 'text-[#0F766E] dark:text-teal-300',
      onClick: openEvidence,
    },
    {
      id: 'interactions',
      short: 'Interactions',
      icon: FlaskConical,
      tint: 'text-indigo-600 dark:text-indigo-300',
      onClick: openInteractions,
    },
    {
      id: 'pathology',
      short: 'Pathology',
      icon: TestTubes,
      tint: 'text-sky-600 dark:text-sky-300',
      onClick: openPathology,
    },
    {
      id: 'guidelines',
      short: 'Guidelines',
      icon: FileText,
      tint: 'text-amber-600 dark:text-amber-300',
      onClick: () => openPdfGuideline(null),
    },
    {
      id: 'derm',
      short: 'Derm Photos',
      icon: Camera,
      tint: 'text-orange-600 dark:text-orange-300',
      onClick: openDermEvidence,
    },
    {
      id: 'accurx',
      short: 'Accurx SMS',
      icon: MessageSquareText,
      tint: 'text-emerald-600 dark:text-emerald-300',
      onClick: openAccurx,
    },
    {
      id: 'explainer',
      short: 'Explainer',
      icon: Users,
      tint: 'text-rose-600 dark:text-rose-300',
      onClick: openPatientExplainer,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-6">
      {/* Centered AMBOSS-Style Instant Search Hero */}
      <section className="pt-1 text-center space-y-3">
        <div className="max-w-2xl mx-auto space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            UK GP Clinical Reference
          </h1>
          <p className="text-[14px] sm:text-[14.5px] text-slate-500 dark:text-slate-400">
            Instant NICE CKS presentations, prescribing doses, 2WW pathways &amp; AKT revision
          </p>
        </div>

        {/* Prominent Centered Search Bar (single focal card on the hero) */}
        <div className="max-w-2xl mx-auto pt-1">
          <div className="relative flex items-center bg-white dark:bg-[#131C2E] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm focus-within:border-[#0F766E] focus-within:ring-4 focus-within:ring-teal-500/10 transition">
            <Search className="w-5 h-5 text-[#0F766E] dark:text-teal-400 ml-4 flex-shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search presentation, drug, or 2WW criteria..."
              aria-label="Search presentation, drug, or 2WW criteria"
              className="w-full min-h-[52px] px-3 pr-10 sm:pr-16 bg-transparent text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
            />
            {query ? (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('gp:open_search'))}
                className="hidden sm:inline-flex absolute right-3 items-center px-2 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                tabIndex={-1}
              >
                ⌘K
              </button>
            )}
          </div>

          {/* Borderless Plain-Text Abbreviation Links */}
          <div className="flex items-center justify-center flex-wrap gap-x-3.5 gap-y-1 mt-2.5 text-[12.5px]">
            <span className="text-slate-400 dark:text-slate-500">Quick search:</span>
            {QUICK_ABBRS.map((abbr) => {
              const active = query.toLowerCase() === abbr.toLowerCase();
              return (
                <button
                  key={abbr}
                  onClick={() => setQuery(active ? '' : abbr)}
                  className={`py-1 min-h-[32px] transition cursor-pointer ${
                    active
                      ? 'text-[#0F766E] dark:text-teal-300 font-semibold underline underline-offset-4'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 font-medium'
                  }`}
                >
                  {abbr}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Soft Borderless Tonal Row: Pinned Clinic Tools */}
      <section aria-label="Pinned clinic tools" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pinned Clinic Tools
          </h2>
          <Link
            href="/tools"
            className="text-xs font-medium text-[#0F766E] dark:text-teal-400 hover:underline inline-flex items-center gap-0.5"
          >
            All tools
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex overflow-x-auto no-scrollbar md:flex-wrap gap-2 pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          {pinnedTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={tool.onClick}
                className="group flex-shrink-0 md:flex-1 md:min-w-[126px] min-h-[46px] bg-slate-100/90 hover:bg-slate-200/75 dark:bg-slate-800/65 dark:hover:bg-slate-800 rounded-xl transition px-3 py-2 flex items-center justify-center md:justify-start gap-2 text-left cursor-pointer"
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${tool.tint}`} />
                <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {tool.short}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtle Borderless External Quick Links */}
        <QuickExternalLinksStrip />
      </section>

      {/* Borderless Horizontal Specialties Tab Bar (Active Bottom Underline Only) */}
      <section aria-label="Filter by specialty" className="space-y-1">
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Specialties
          </h2>
          <Link
            href="/akt"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0F766E] dark:hover:text-teal-400 transition"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>
              AKT: {masteryCounts.confident}/{presentations.length} confident
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 -mx-3 px-3 sm:mx-0 sm:px-0">
          <button
            onClick={() => setSelectedSpecialty('all')}
            className={`relative flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] text-[13.5px] transition whitespace-nowrap border-b-2 -mb-px cursor-pointer ${
              selectedSpecialty === 'all'
                ? 'border-[#0F766E] dark:border-teal-400 text-[#0F766E] dark:text-teal-300 font-semibold'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
            }`}
          >
            <SpecialtyGlyph specialtyId="all" className="w-3.5 h-3.5 opacity-80" />
            <span>All</span>
            <span className="text-[11.5px] text-slate-400 dark:text-slate-500 font-normal ml-0.5">
              {presentations.length}
            </span>
          </button>

          {SPECIALTIES.map((spec) => {
            const isActive = selectedSpecialty === spec.id;
            const count = specialtyCounts[spec.id] || 0;
            return (
              <button
                key={spec.id}
                onClick={() => setSelectedSpecialty(isActive ? 'all' : spec.id)}
                className={`relative flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] text-[13.5px] transition whitespace-nowrap border-b-2 -mb-px cursor-pointer ${
                  isActive
                    ? 'border-[#0F766E] dark:border-teal-400 text-[#0F766E] dark:text-teal-300 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                }`}
              >
                <SpecialtyGlyph specialtyId={spec.id} className="w-3.5 h-3.5 opacity-80" />
                <span>{spec.label}</span>
                {count > 0 && (
                  <span className="text-[11.5px] text-slate-400 dark:text-slate-500 font-normal ml-0.5">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Calm Scannable Vertical Presentations List */}
      <section aria-label="Presentations" className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white">
              {selectedSpecialty === 'all'
                ? 'All Presentations'
                : getSpecialtyMeta(selectedSpecialty).label}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredPresentations.length}
            </span>
          </div>

          {/* Subtle Borderless Status Filter Links */}
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar text-[12.5px]">
            {(
              [
                { id: 'all', label: 'All status', dot: null },
                { id: 'not_started', label: 'Not started', dot: 'bg-slate-300 dark:bg-slate-600' },
                { id: 'reviewing', label: 'Reviewing', dot: 'bg-amber-400' },
                { id: 'confident', label: 'Confident', dot: 'bg-emerald-500' },
              ] as const
            ).map((opt) => {
              const active = masteryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setMasteryFilter(opt.id)}
                  className={`flex-shrink-0 inline-flex items-center gap-1.5 min-h-[34px] transition cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white font-semibold underline underline-offset-4 decoration-[#0F766E] dark:decoration-teal-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
                  }`}
                >
                  {opt.dot && <span className={`w-2 h-2 rounded-full ${opt.dot}`} />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline-Divided Vertical Rows */}
        {loading ? (
          <div className="bg-white dark:bg-[#131C2E] rounded-2xl divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="h-[52px] px-4 flex items-center animate-pulse">
                <div className="h-4 w-48 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : filteredPresentations.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200">
              No presentations match your filter
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Try clearing your search query or switching back to All specialties.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedSpecialty('all');
                setMasteryFilter('all');
              }}
              className="mt-2 inline-flex items-center px-4 min-h-[42px] rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#115E59] transition"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#131C2E] rounded-2xl shadow-xs overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredPresentations.map((item) => {
              const status: MasteryStatus = masteryMap[item.id] || 'not_started';
              return (
                <Link
                  key={item.id}
                  href={`/doc/${item.id}`}
                  className="group px-4 py-3 min-h-[52px] flex items-center justify-between gap-3 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Left: Subtle icon + clean Title */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="text-slate-400 dark:text-slate-500 group-hover:text-[#0F766E] dark:group-hover:text-teal-400 transition-colors flex-shrink-0">
                      <SpecialtyGlyph specialtyId={item.specialtyId} className="w-4 h-4" />
                    </span>
                    <span className="text-[15px] font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors truncate">
                      {item.title}
                    </span>
                  </div>

                  {/* Right: Muted specialty text + clean status dot/label */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className="hidden sm:inline text-[12.5px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                      {item.specialtyMeta.label}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 min-w-[16px] sm:min-w-[84px] justify-end text-[12px] text-slate-500 dark:text-slate-400"
                      title={`AKT Status: ${getMasteryLabel(status)}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ring-2 flex-shrink-0 ${getMasteryDotClass(
                          status
                        )}`}
                      />
                      <span className="hidden sm:inline whitespace-nowrap">
                        {status === 'not_started' ? '—' : getMasteryLabel(status)}
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
