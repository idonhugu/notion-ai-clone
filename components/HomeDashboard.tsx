'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  FlaskConical,
  TestTubes,
  Camera,
  MessageSquareText,
  Users,
  X,
  ChevronRight,
  GraduationCap,
  CalendarClock,
  History,
  Plus,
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
  deduplicatePresentations,
  MasteryStatus,
  getAllMasteryMap,
  getMasteryDotClass,
  getMasteryLabel,
  RecentlyViewedItem,
  getRecentlyViewed,
} from '@/lib/clinicalTaxonomy';
import { SpecialtyGlyph } from './SpecialtyIcon';
import { QuickExternalLinksStrip } from './QuickExternalLinks';
import { MedicalNewsCard } from './MedicalNewsCard';
import { useClinicalTools } from './ClinicalToolsContext';

interface HomeDashboardProps {
  documents: Document[];
  loading?: boolean;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getAktCountdown(): { days: number; weeks: number; label: string } | null {
  const target = new Date('2027-10-01T09:00:00Z').getTime();
  const diffMs = target - Date.now();
  if (diffMs <= 0) {
    return { days: 0, weeks: 0, label: 'AKT · Oct 2027' };
  }
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const weeks = Math.floor(days / 7);
  return {
    days,
    weeks,
    label: `${days}d (${weeks}w) left`,
  };
}

export function HomeDashboard({ documents, loading = false }: HomeDashboardProps) {
  const [query, setQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<SpecialtyId>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus>('all');
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>({});
  const [recentItems, setRecentItems] = useState<RecentlyViewedItem[]>([]);
  const [greeting, setGreeting] = useState<string>('');
  const [countdown, setCountdown] = useState<{ days: number; weeks: number; label: string } | null>(
    null
  );

  const {
    openInteractions,
    openPathology,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
  } = useClinicalTools();

  useEffect(() => {
    setGreeting(getTimeOfDayGreeting());
    setCountdown(getAktCountdown());
    setMasteryMap(getAllMasteryMap());
    setRecentItems(getRecentlyViewed());

    const onMasteryUpdate = () => setMasteryMap(getAllMasteryMap());
    const onRecentUpdate = () => setRecentItems(getRecentlyViewed());
    window.addEventListener('gp:mastery_updated', onMasteryUpdate);
    window.addEventListener('gp:recent_updated', onRecentUpdate);
    return () => {
      window.removeEventListener('gp:mastery_updated', onMasteryUpdate);
      window.removeEventListener('gp:recent_updated', onRecentUpdate);
    };
  }, []);

  const presentations = useMemo(() => {
    const activeChildren = documents.filter(
      (d) => !d.is_archived && d.parent_id === GP_HUB_ID
    );
    return deduplicatePresentations(activeChildren)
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
    const total = presentations.length;
    const pct = total > 0 ? Math.round((confident / total) * 100) : 0;
    return {
      confident,
      reviewing,
      total,
      pct,
      notStarted: Math.max(0, total - confident - reviewing),
    };
  }, [presentations, masteryMap]);

  const pinnedTools = [
    {
      id: 'interactions',
      short: 'Interactions',
      icon: FlaskConical,
      tileClass:
        'bg-[#EDE8F8]/75 hover:bg-[#EDE8F8] border-[#DFD6F2] dark:bg-[#2C263B]/75 dark:hover:bg-[#2C263B] dark:border-[#403756]',
      iconTint: 'text-[#5B4B85] dark:text-[#C1B3E8]',
      onClick: openInteractions,
    },
    {
      id: 'pathology',
      short: 'Pathology',
      icon: TestTubes,
      tileClass:
        'bg-[#E0F0FA]/75 hover:bg-[#E0F0FA] border-[#C7E0F0] dark:bg-[#1F2E39]/75 dark:hover:bg-[#1F2E39] dark:border-[#32495A]',
      iconTint: 'text-[#2F647B] dark:text-[#9CC8E6]',
      onClick: openPathology,
    },
    {
      id: 'derm',
      short: 'Derm Photos',
      icon: Camera,
      tileClass:
        'bg-[#FDF3D7]/75 hover:bg-[#FDF3D7] border-[#EEE0B4] dark:bg-[#362F1E]/75 dark:hover:bg-[#362F1E] dark:border-[#52462B]',
      iconTint: 'text-[#7A5E22] dark:text-[#E5CA7E]',
      onClick: openDermEvidence,
    },
    {
      id: 'accurx',
      short: 'Accurx SMS',
      icon: MessageSquareText,
      tileClass:
        'bg-[#E6F3EE]/80 hover:bg-[#E6F3EE] border-[#CBE0D7] dark:bg-[#22332C]/80 dark:hover:bg-[#22332C] dark:border-[#355246]',
      iconTint: 'text-[#3D6A58] dark:text-[#98C7B4]',
      onClick: openAccurx,
    },
    {
      id: 'explainer',
      short: 'Explainer',
      icon: Users,
      tileClass:
        'bg-[#F8E1E7]/75 hover:bg-[#F8E1E7] border-[#ECCAD3] dark:bg-[#3A252B]/75 dark:hover:bg-[#3A252B] dark:border-[#57353F]',
      iconTint: 'text-[#8F4358] dark:text-[#E8A5B8]',
      onClick: openPatientExplainer,
    },
  ];

  return (
    <div className="relative overflow-x-clip">
      {/* Ultra-subtle ambient radial pastel wash behind hero & search bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(1150px,130vw)] h-[460px] -z-10 opacity-85 dark:opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse 52% 48% at 50% 24%, rgba(127, 175, 155, 0.24) 0%, rgba(232, 243, 238, 0.18) 38%, rgba(237, 232, 248, 0.16) 64%, rgba(248, 225, 231, 0.12) 82%, transparent 100%)',
        }}
      />

      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* Personalised Soft Pastel Hero + Search */}
      <section className="pt-1 text-center space-y-3.5">
        <div className="max-w-2xl mx-auto space-y-1.5">
          {greeting && (
            <p className="text-[12.5px] font-medium tracking-wide text-[#3D6A58] dark:text-[#98C7B4]">
              {greeting}, Laksha
            </p>
          )}
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#2A3330] dark:text-[#E8EFEC]">
            Laksha&apos;s GP Workplace
          </h1>
          <p className="text-[14px] sm:text-[14.5px] text-[#424D49] dark:text-[#A3B3AC]">
            West Herts &middot; NICE CKS, prescribing, 2WW pathways &amp; AKT
          </p>

          {/* Compact Pastel AKT Countdown Pill (client-calculated to 2027-10-01) */}
          <div className="pt-1 flex items-center justify-center">
            <Link
              href="/akt"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE8F8] dark:bg-[#2C263B] border border-[#D8CEEE] dark:border-[#463C5E] text-[12px] font-medium text-[#2A3330] dark:text-[#DFD7F5] hover:border-[#A695CE] transition"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#5B4B85] dark:text-[#C1B3E8]" />
              <span className="font-semibold">AKT &middot; Oct 2027</span>
              {countdown && countdown.days > 0 && (
                <>
                  <span className="opacity-40">&middot;</span>
                  <span className="tabular-nums text-[#424D49] dark:text-[#CBC0EC]">
                    {countdown.days} days ({countdown.weeks} wks)
                  </span>
                </>
              )}
            </Link>
          </div>
        </div>

        {/* Prominent Centered Frosted Search Bar */}
        <div className="max-w-2xl mx-auto pt-1.5">
          <div className="relative flex items-center bg-white/85 dark:bg-[#1C2421]/85 backdrop-blur-sm rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] focus-within:border-[#7FAF9B] focus-within:ring-4 focus-within:ring-[#7FAF9B]/20 transition-all duration-150">
            <Search className="w-5 h-5 text-[#3D6A58] dark:text-[#98C7B4] ml-4.5 flex-shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search presentation, drug, or 2WW criteria..."
              aria-label="Search presentation, drug, or 2WW criteria"
              className="w-full min-h-[58px] py-1 px-3.5 pr-10 sm:pr-16 bg-transparent text-[15.5px] text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] dark:placeholder:text-[#7D9189] outline-none"
            />
            {query ? (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 p-2 rounded-lg text-[#5C6B66] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C]"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('gp:open_search'))}
                className="hidden sm:inline-flex absolute right-3 items-center px-2 py-1 rounded-md text-xs font-medium bg-[#F1F6F3] dark:bg-[#222C28] text-[#424D49] dark:text-[#A3B3AC] border border-[#DCE7E2] dark:border-[#2C3833]"
                tabIndex={-1}
              >
                ⌘K
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Soft Pastel Tonal Row: Pinned Clinic Tools */}
      <section aria-label="Pinned clinic tools" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#424D49] dark:text-[#A3B3AC]">
            Pinned Clinic Tools
          </h2>
          <Link
            href="/tools"
            className="text-xs font-medium text-[#3D6A58] dark:text-[#98C7B4] hover:underline inline-flex items-center gap-0.5"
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
                className={`group flex-shrink-0 md:flex-1 md:min-w-[126px] min-h-[48px] rounded-xl border shadow-[0_2px_12px_rgba(42,51,48,0.04)] hover:-translate-y-0.5 transition-all duration-150 px-3 py-2 flex items-center justify-center md:justify-start gap-2 text-left cursor-pointer ${tool.tileClass}`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${tool.iconTint}`} />
                <span className="text-[13px] font-medium text-[#2A3330] dark:text-[#E8EFEC] whitespace-nowrap">
                  {tool.short}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtle Borderless External Quick Links */}
        <QuickExternalLinksStrip />
      </section>

      {/* Calm Sage/Buttercream UK Medical News & Guideline Radar Card */}
      <MedicalNewsCard />

      {/* Borderless Horizontal Specialties Tab Bar + Soft Sage AKT Progress Bar */}
      <section aria-label="Filter by specialty" className="space-y-1.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#424D49] dark:text-[#A3B3AC]">
            Specialties
          </h2>

          <Link
            href="/akt"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#424D49] dark:text-[#A3B3AC] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] transition"
            title={`${masteryCounts.pct}% of presentations marked confident`}
          >
            {/* Tiny circular sage progress ring */}
            <svg className="w-5 h-5 -rotate-90 flex-shrink-0" viewBox="0 0 20 20" aria-hidden="true">
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                strokeWidth="2.5"
                className="stroke-[#E6F3EE] dark:stroke-[#22332C]"
              />
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 7.5}
                strokeDashoffset={
                  2 * Math.PI * 7.5 * (1 - Math.min(100, Math.max(0, masteryCounts.pct)) / 100)
                }
                className="stroke-[#7FAF9B] dark:stroke-[#8EC0AC] transition-all duration-300"
              />
            </svg>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <GraduationCap className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
              <span>
                AKT:{' '}
                <strong className="font-semibold text-[#2A3330] dark:text-[#E8EFEC] tabular-nums">
                  {masteryCounts.confident}/{masteryCounts.total}
                </strong>{' '}
                confident
              </span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 -mx-3 px-3 sm:mx-0 sm:px-0">
          <button
            onClick={() => setSelectedSpecialty('all')}
            className={`relative flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-full text-[13px] transition-all duration-150 whitespace-nowrap cursor-pointer ${
              selectedSpecialty === 'all'
                ? 'bg-[#E6F3EE] dark:bg-[#22332C] text-[#2B5446] dark:text-[#CBE6DA] font-semibold border border-[#C4DDD3] dark:border-[#355246] shadow-[0_2px_8px_rgba(42,51,48,0.04)]'
                : 'border border-transparent text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] font-medium'
            }`}
          >
            <SpecialtyGlyph specialtyId="all" className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" />
            <span>All</span>
            <span className="text-[11.5px] opacity-70 font-normal ml-0.5">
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
                className={`relative flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-full text-[13px] transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? `${spec.badgeClass} font-semibold border shadow-[0_2px_8px_rgba(42,51,48,0.04)]`
                    : 'border border-transparent text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] font-medium'
                }`}
              >
                <SpecialtyGlyph
                  specialtyId={spec.id}
                  className={`w-3.5 h-3.5 ${
                    isActive ? spec.textColorClass : 'opacity-75'
                  }`}
                />
                <span>{spec.label}</span>
                {count > 0 && (
                  <span className="text-[11.5px] opacity-70 font-normal ml-0.5">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Viewed Chips (hidden cleanly when empty) */}
      {recentItems.length > 0 && (
        <section aria-label="Recently viewed" className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#424D49] dark:text-[#A3B3AC]">
            <History className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" />
            <span>Recently viewed</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap -mx-3 px-3 sm:mx-0 sm:px-0">
            {recentItems.slice(0, 4).map((recent) => {
              const meta = getSpecialtyMeta(recent.specialtyId);
              return (
                <Link
                  key={recent.id}
                  href={`/doc/${recent.id}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[38px] rounded-xl bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] hover:border-[#7FAF9B] hover:bg-[#E6F3EE]/50 hover:-translate-y-0.5 dark:hover:bg-[#22332C] text-[13px] font-medium text-[#2A3330] dark:text-[#E8EFEC] transition-all duration-150 max-w-[240px] flex-shrink-0"
                >
                  <span className={`${meta.textColorClass} flex-shrink-0`}>
                    <SpecialtyGlyph specialtyId={recent.specialtyId} className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">{recent.title}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Calm Scannable Vertical Presentations List */}
      <section aria-label="Presentations" className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-[15.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
              {selectedSpecialty === 'all'
                ? 'All Presentations'
                : getSpecialtyMeta(selectedSpecialty).label}
            </h2>
            <span className="text-xs text-[#424D49] dark:text-[#A3B3AC] tabular-nums">
              {filteredPresentations.length}
            </span>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('gp:open_new_presentation'))}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-full bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B]/80 text-[#2B5446] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/60 dark:text-[#CBE6DA] text-[12px] font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>New Presentation</span>
            </button>
          </div>

          {/* Subtle Borderless Status Filter Links */}
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar text-[12.5px]">
            {(
              [
                { id: 'all', label: 'All status', dot: null },
                { id: 'not_started', label: 'Not started', dot: 'bg-[#CBD6D1] dark:bg-[#3A4843]' },
                { id: 'reviewing', label: 'Reviewing', dot: 'bg-[#E2B857]' },
                { id: 'confident', label: 'Confident', dot: 'bg-[#7FAF9B]' },
              ] as const
            ).map((opt) => {
              const active = masteryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setMasteryFilter(opt.id)}
                  className={`flex-shrink-0 inline-flex items-center gap-1.5 min-h-[34px] transition cursor-pointer ${
                    active
                      ? 'text-[#2A3330] dark:text-[#E8EFEC] font-semibold underline underline-offset-4 decoration-[#7FAF9B] dark:decoration-[#8EC0AC]'
                      : 'text-[#424D49] dark:text-[#A3B3AC] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] font-medium'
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
          <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] divide-y divide-[#EDF3F0] dark:divide-[#26312D] shadow-[0_2px_12px_rgba(42,51,48,0.04)]">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="h-[52px] px-4 flex items-center animate-pulse">
                <div className="h-4 w-48 rounded bg-[#E6F3EE] dark:bg-[#22332C]" />
              </div>
            ))}
          </div>
        ) : filteredPresentations.length === 0 ? (
          <div className="py-12 text-center space-y-2 bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)]">
            <p className="text-[15px] font-medium text-[#2A3330] dark:text-[#E8EFEC]">
              No presentations match your filter
            </p>
            <p className="text-sm text-[#424D49] dark:text-[#A3B3AC]">
              Try clearing your search query or switching back to All specialties.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedSpecialty('all');
                setMasteryFilter('all');
              }}
              className="mt-2 inline-flex items-center px-4 min-h-[42px] rounded-xl bg-[#E6F3EE] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:text-[#E8EFEC] text-sm font-semibold hover:bg-[#D4EADF] dark:hover:bg-[#2B433A] transition"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] overflow-hidden divide-y divide-[#EDF3F0] dark:divide-[#26312D]">
            {filteredPresentations.map((item) => {
              const status: MasteryStatus = masteryMap[item.id] || 'not_started';
              return (
                <Link
                  key={item.id}
                  href={`/doc/${item.id}`}
                  className="group px-4 py-3 min-h-[54px] flex items-center justify-between gap-3 hover:bg-[#F3F8F5] dark:hover:bg-[#222C28] hover:-translate-y-0.5 transition-all duration-150"
                >
                  {/* Left: Soft pastel-coded specialty icon + clean Title */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`${item.specialtyMeta.textColorClass} flex-shrink-0 opacity-90 group-hover:opacity-100 transition-opacity`}
                    >
                      <SpecialtyGlyph specialtyId={item.specialtyId} className="w-4 h-4" />
                    </span>
                    <span className="text-[15px] font-medium text-[#2A3330] dark:text-[#E8EFEC] group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors truncate">
                      {item.title}
                    </span>
                  </div>

                  {/* Right: Subtle pastel specialty badge + clean status dot/label */}
                  <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11.5px] font-medium whitespace-nowrap ${item.specialtyMeta.badgeClass}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${item.specialtyMeta.dotColorClass}`}
                      />
                      {item.specialtyMeta.label}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 min-w-[16px] sm:min-w-[84px] justify-end text-[12px] text-[#424D49] dark:text-[#A3B3AC]"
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
    </div>
  );
}
