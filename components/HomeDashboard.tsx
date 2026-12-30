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
import { SpecialtyGlyph, SpecialtyIconBox } from './SpecialtyIcon';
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
      label: 'Clinical Evidence',
      short: 'Evidence',
      icon: BookOpen,
      tint: 'bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300',
      onClick: openEvidence,
    },
    {
      id: 'interactions',
      label: 'Drug Interactions',
      short: 'Interactions',
      icon: FlaskConical,
      tint: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      onClick: openInteractions,
    },
    {
      id: 'pathology',
      label: 'Pathology',
      short: 'Pathology',
      icon: TestTubes,
      tint: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      onClick: openPathology,
    },
    {
      id: 'guidelines',
      label: 'Guidelines',
      short: 'Guidelines',
      icon: FileText,
      tint: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      onClick: () => openPdfGuideline(null),
    },
    {
      id: 'derm',
      label: 'Derm Photos',
      short: 'Derm Photos',
      icon: Camera,
      tint: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
      onClick: openDermEvidence,
    },
    {
      id: 'accurx',
      label: 'Accurx SMS',
      short: 'Accurx SMS',
      icon: MessageSquareText,
      tint: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      onClick: openAccurx,
    },
    {
      id: 'explainer',
      label: 'Patient Explainer',
      short: 'Explainer',
      icon: Users,
      tint: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      onClick: openPatientExplainer,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Centered AMBOSS-Style Instant Search Hero */}
      <section className="pt-0.5 sm:pt-1.5 text-center space-y-2.5">
        <div className="max-w-2xl mx-auto space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            UK GP Clinical Reference
          </h1>
          <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 dark:text-slate-400">
            Instant NICE CKS presentations, prescribing doses, 2WW pathways &amp; AKT revision
          </p>
        </div>

        {/* Prominent Centered Search Bar */}
        <div className="max-w-2xl mx-auto pt-1">
          <div className="relative flex items-center bg-white dark:bg-[#131C2E] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm focus-within:border-[#0F766E] focus-within:ring-4 focus-within:ring-teal-500/10 transition">
            <Search className="w-5 h-5 text-[#0F766E] dark:text-teal-400 ml-4 flex-shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search presentation, drug, or 2WW criteria..."
              aria-label="Search presentation, drug, or 2WW criteria"
              className="w-full min-h-[54px] px-3 pr-10 sm:pr-20 bg-transparent text-[15px] sm:text-[15.5px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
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
                className="hidden sm:inline-flex absolute right-3 items-center px-2 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                tabIndex={-1}
              >
                ⌘K
              </button>
            )}
          </div>

          {/* Subtle Abbreviation Hints */}
          <div className="flex items-center justify-center flex-wrap gap-1.5 mt-2.5">
            {QUICK_ABBRS.map((abbr) => (
              <button
                key={abbr}
                onClick={() => setQuery(query === abbr ? '' : abbr)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                  query.toLowerCase() === abbr.toLowerCase()
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white dark:bg-[#131C2E] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-500/60 hover:text-[#0F766E] dark:hover:text-teal-300'
                }`}
              >
                {abbr}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Single Slim Bento Row of Pinned Clinic Tools */}
      <section aria-label="Pinned clinic tools">
        <div className="flex items-center justify-between mb-2">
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

        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          {pinnedTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={tool.onClick}
                className="group flex-shrink-0 sm:flex-1 sm:min-w-[138px] min-h-[48px] bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#0F766E]/60 hover:shadow transition px-3 py-2 flex items-center gap-2 text-left"
              >
                <span
                  className={`w-7 h-7 rounded-lg ${tool.tint} inline-flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[12.5px] font-semibold leading-tight text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {tool.short}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Quick External Links Strip */}
      <QuickExternalLinksStrip />

      {/* Specialty Icon Tiles / Filter Pills */}
      <section aria-label="Filter by specialty" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Specialties
          </h2>
          <Link
            href="/akt"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F766E] dark:hover:text-teal-400 transition"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>
              AKT: {masteryCounts.confident}/{presentations.length} confident
            </span>
          </Link>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 sm:flex-wrap">
          <button
            onClick={() => setSelectedSpecialty('all')}
            className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl border text-[13.5px] font-medium transition ${
              selectedSpecialty === 'all'
                ? 'bg-[#0F766E] text-white border-[#0F766E] dark:bg-teal-500 dark:text-slate-950 dark:border-teal-500 shadow-sm'
                : 'bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <SpecialtyGlyph specialtyId="all" className="w-4 h-4" />
            <span>All</span>
            <span
              className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                selectedSpecialty === 'all'
                  ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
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
                className={`flex-shrink-0 inline-flex items-center gap-2 px-3 min-h-[44px] rounded-xl border text-[13.5px] font-medium transition ${
                  isActive
                    ? `${spec.activeTileClass} shadow-sm`
                    : 'bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <SpecialtyGlyph
                  specialtyId={spec.id}
                  className={`w-4 h-4 ${isActive ? 'text-white' : ''}`}
                />
                <span>{spec.label}</span>
                {count > 0 && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Presentations Header + Mastery Filter */}
      <section aria-label="Presentations" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-semibold text-slate-900 dark:text-white">
              {selectedSpecialty === 'all'
                ? 'All Presentations'
                : getSpecialtyMeta(selectedSpecialty).label}
            </h2>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {filteredPresentations.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: 'All status', dot: null },
                { id: 'not_started', label: 'Not started', dot: 'bg-slate-300 dark:bg-slate-600' },
                { id: 'reviewing', label: 'Reviewing', dot: 'bg-amber-400' },
                { id: 'confident', label: 'Confident', dot: 'bg-emerald-500' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setMasteryFilter(opt.id)}
                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-lg text-xs font-medium border transition ${
                  masteryFilter === opt.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                    : 'bg-white dark:bg-[#131C2E] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                {opt.dot && <span className={`w-2 h-2 rounded-full ${opt.dot}`} />}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Presentation Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[78px] rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 animate-pulse p-4"
              />
            ))}
          </div>
        ) : filteredPresentations.length === 0 ? (
          <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
            <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200">
              No presentations match your filter
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Try clearing the search query or selecting All specialties.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedSpecialty('all');
                setMasteryFilter('all');
              }}
              className="mt-2 inline-flex items-center px-4 min-h-[44px] rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#115E59] transition"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPresentations.map((item) => {
              const status: MasteryStatus = masteryMap[item.id] || 'not_started';
              return (
                <Link
                  key={item.id}
                  href={`/doc/${item.id}`}
                  className="group bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#0F766E]/60 hover:shadow-md transition p-3.5 min-h-[76px] flex items-start gap-3"
                >
                  <SpecialtyIconBox specialtyId={item.specialtyId} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
                        {item.title}
                      </h3>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ring-2 mt-1.5 flex-shrink-0 ${getMasteryDotClass(
                          status
                        )}`}
                        title={`AKT Status: ${getMasteryLabel(status)}`}
                        aria-label={`AKT Status: ${getMasteryLabel(status)}`}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${item.specialtyMeta.badgeClass}`}
                      >
                        {item.specialtyMeta.shortLabel}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0F766E] dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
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
