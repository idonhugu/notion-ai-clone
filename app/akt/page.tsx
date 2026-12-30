'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Circle,
  ChevronRight,
  GraduationCap,
  CalendarClock,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SpecialtyIconBox } from '@/components/SpecialtyIcon';
import { Document } from '@/lib/types';
import { fetchAllDocuments } from '@/lib/api/documents';
import {
  GP_HUB_ID,
  SPECIALTIES,
  classifySpecialty,
  getSpecialtyMeta,
  stripEmojis,
  deduplicatePresentations,
  MasteryStatus,
  getAllMasteryMap,
  setMasteryStatus,
  getMasteryDotClass,
} from '@/lib/clinicalTaxonomy';

function getAktCountdown(): { days: number; weeks: number } | null {
  const diffMs = new Date('2027-10-01T09:00:00Z').getTime() - Date.now();
  if (diffMs <= 0) return { days: 0, weeks: 0 };
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return { days, weeks: Math.floor(days / 7) };
}

export default function AktRevisionPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>({});
  const [activeTab, setActiveTab] = useState<'reviewing' | 'not_started' | 'confident'>(
    'reviewing'
  );
  const [countdown, setCountdown] = useState<{ days: number; weeks: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetchAllDocuments().then((docs) => {
      if (active && Array.isArray(docs)) setDocuments(docs);
    });
    setMasteryMap(getAllMasteryMap());
    setCountdown(getAktCountdown());
    const onUpdate = () => setMasteryMap(getAllMasteryMap());
    window.addEventListener('gp:mastery_updated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('gp:mastery_updated', onUpdate);
    };
  }, []);

  const presentations = useMemo(() => {
    const active = documents.filter((d) => !d.is_archived && d.parent_id === GP_HUB_ID);
    return deduplicatePresentations(active)
      .map((d) => {
        const specId = classifySpecialty(d.title || '');
        return {
          id: d.id,
          title: stripEmojis(d.title || 'Untitled'),
          specialtyId: specId,
          specialtyMeta: getSpecialtyMeta(specId),
          status: (masteryMap[d.id] || 'not_started') as MasteryStatus,
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [documents, masteryMap]);

  const counts = useMemo(() => {
    let confident = 0;
    let reviewing = 0;
    for (const p of presentations) {
      if (p.status === 'confident') confident++;
      else if (p.status === 'reviewing') reviewing++;
    }
    return {
      total: presentations.length,
      confident,
      reviewing,
      not_started: Math.max(0, presentations.length - confident - reviewing),
    };
  }, [presentations]);

  const pct = counts.total > 0 ? Math.round((counts.confident / counts.total) * 100) : 0;

  const specialtyStats = useMemo(() => {
    return SPECIALTIES.map((spec) => {
      const items = presentations.filter((p) => p.specialtyId === spec.id);
      const conf = items.filter((p) => p.status === 'confident').length;
      const rev = items.filter((p) => p.status === 'reviewing').length;
      return {
        spec,
        total: items.length,
        confident: conf,
        reviewing: rev,
        pct: items.length > 0 ? Math.round((conf / items.length) * 100) : 0,
      };
    }).filter((s) => s.total > 0);
  }, [presentations]);

  const queueItems = useMemo(
    () => presentations.filter((p) => p.status === activeTab),
    [presentations, activeTab]
  );

  const cycleStatus = (id: string, current: MasteryStatus) => {
    const next: MasteryStatus =
      current === 'not_started'
        ? 'reviewing'
        : current === 'reviewing'
        ? 'confident'
        : 'not_started';
    setMasteryStatus(id, next);
  };

  return (
    <AppShell onDocumentsLoaded={setDocuments}>
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
              <GraduationCap className="w-4 h-4" />
              AKT Revision Tracker
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#2A3330] dark:text-[#E8EFEC] mt-1">
              Exam Progress &amp; Review Queue
            </h1>
            <p className="text-[15px] text-[#424D49] dark:text-[#A3B3AC] mt-1">
              Every topic opens straight into AKT Mode with cut-offs, traps, and active recall cards.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDE8F8] dark:bg-[#2C263B] border border-[#D8CEEE] dark:border-[#463C5E] text-[12px] font-medium text-[#2A3330] dark:text-[#DFD7F5] self-start flex-shrink-0">
            <CalendarClock className="w-3.5 h-3.5 text-[#5B4B85] dark:text-[#C1B3E8]" />
            <span className="font-semibold">AKT &middot; Oct 2027</span>
            {countdown && countdown.days > 0 && (
              <>
                <span className="opacity-40">&middot;</span>
                <span className="tabular-nums text-[#424D49] dark:text-[#CBC0EC]">
                  {countdown.days}d ({countdown.weeks}w)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#E6F3EE]/80 dark:bg-[#22332C] rounded-xl border border-[#C8DED5] dark:border-[#355246] shadow-xs p-4">
            <div className="text-xs font-medium text-[#424D49] dark:text-[#B5D6C7]">
              Syllabus Mastery
            </div>
            <div className="text-2xl font-bold text-[#2A3330] dark:text-[#E8EFEC] mt-1 tabular-nums">
              {pct}%
            </div>
            <div className="w-full h-2 rounded-full bg-white/80 dark:bg-[#141A18]/60 mt-2 overflow-hidden">
              <div
                className="h-full bg-[#7FAF9B] dark:bg-[#8EC0AC] rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <button
            onClick={() => setActiveTab('confident')}
            className="bg-white dark:bg-[#1C2421] rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] shadow-xs p-4 text-left hover:border-[#7FAF9B] transition cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#3D6A58] dark:text-[#98C7B4]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confident
            </div>
            <div className="text-2xl font-bold text-[#2A3330] dark:text-[#E8EFEC] mt-1 tabular-nums">
              {counts.confident}
            </div>
            <div className="text-xs text-[#424D49] dark:text-[#A3B3AC] mt-1">
              of {counts.total} topics
            </div>
          </button>

          <button
            onClick={() => setActiveTab('reviewing')}
            className="bg-[#FDF3D7]/60 dark:bg-[#362F1E]/70 rounded-xl border border-[#EBDBAD] dark:border-[#52462B] shadow-xs p-4 text-left hover:border-[#D6B869] transition cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#7A5E22] dark:text-[#E8CE82]">
              <Clock className="w-3.5 h-3.5" />
              Reviewing
            </div>
            <div className="text-2xl font-bold text-[#2A3330] dark:text-[#F5E5B8] mt-1 tabular-nums">
              {counts.reviewing}
            </div>
            <div className="text-xs text-[#424D49] dark:text-[#D5C392] mt-1">
              in active revision
            </div>
          </button>

          <button
            onClick={() => setActiveTab('not_started')}
            className="bg-[#E0F0FA]/55 dark:bg-[#1F2E39]/70 rounded-xl border border-[#C7E0F0] dark:border-[#32495A] shadow-xs p-4 text-left hover:border-[#86B6D6] transition cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#356480] dark:text-[#9FCBE8]">
              <Circle className="w-3.5 h-3.5" />
              Not started
            </div>
            <div className="text-2xl font-bold text-[#2A3330] dark:text-[#CFE6F7] mt-1 tabular-nums">
              {counts.not_started}
            </div>
            <div className="text-xs text-[#424D49] dark:text-[#9FCBE8] mt-1">remaining</div>
          </button>
        </div>

        {/* Specialty Progress Bars */}
        <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#DCE7E2] dark:border-[#2C3833] shadow-xs p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
            Progress by Specialty
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
            {specialtyStats.map((s) => (
              <div key={s.spec.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-[#2A3330] dark:text-[#E8EFEC]">
                    {s.spec.label}
                  </span>
                  <span className="text-xs text-[#424D49] dark:text-[#A3B3AC] tabular-nums">
                    {s.confident}/{s.total} confident
                    {s.reviewing > 0 ? ` · ${s.reviewing} reviewing` : ''}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F1F6F3] dark:bg-[#222C28] overflow-hidden flex">
                  <div
                    className={`h-full ${s.spec.barColorClass} transition-all`}
                    style={{ width: `${s.pct}%` }}
                  />
                  {s.reviewing > 0 && (
                    <div
                      className="h-full bg-[#E8CE82] dark:bg-[#C7A54F]/70 transition-all"
                      style={{ width: `${Math.round((s.reviewing / s.total) * 100)}%` }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Revision Queue Tabs */}
        <section className="space-y-3">
          <div className="flex items-center gap-1 p-1 bg-[#E6F3EE]/80 dark:bg-[#222C28] border border-[#DCE7E2] dark:border-[#2C3833] rounded-xl w-fit">
            {(
              [
                { id: 'reviewing', label: `Reviewing (${counts.reviewing})` },
                { id: 'not_started', label: `Not started (${counts.not_started})` },
                { id: 'confident', label: `Confident (${counts.confident})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 min-h-[38px] rounded-lg text-[13px] font-medium transition cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-[#1C2421] text-[#2A3330] dark:text-[#E8EFEC] shadow-xs'
                    : 'text-[#424D49] dark:text-[#A3B3AC] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {queueItems.length === 0 ? (
            <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#DCE7E2] dark:border-[#2C3833] p-8 text-center text-sm text-[#424D49] dark:text-[#A3B3AC]">
              No presentations currently marked as &ldquo;
              {activeTab === 'not_started'
                ? 'Not started'
                : activeTab === 'reviewing'
                ? 'Reviewing'
                : 'Confident'}
              &rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {queueItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#1C2421] rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] hover:-translate-y-0.5 shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-3.5 flex items-center gap-3 transition-all duration-150"
                >
                  <SpecialtyIconBox specialtyId={item.specialtyId} size="sm" />
                  <Link
                    href={`/doc/${item.id}?mode=akt`}
                    className="flex-1 min-w-0 group"
                  >
                    <div className="text-[14.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] truncate group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#424D49] dark:text-[#A3B3AC]">
                      {item.specialtyMeta.label}
                    </div>
                  </Link>
                  <button
                    onClick={() => cycleStatus(item.id, item.status)}
                    title="Cycle mastery status"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition cursor-pointer"
                  >
                    <span
                      className={`w-3 h-3 rounded-full ring-2 ${getMasteryDotClass(
                        item.status
                      )}`}
                    />
                  </button>
                  <Link
                    href={`/doc/${item.id}?mode=akt`}
                    className="p-1.5 text-[#7FAF9B] hover:text-[#3D6A58] dark:hover:text-[#98C7B4]"
                    aria-label={`Open ${item.title} in AKT mode`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
