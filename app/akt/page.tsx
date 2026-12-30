'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Circle,
  ChevronRight,
  GraduationCap,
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
  MasteryStatus,
  getAllMasteryMap,
  setMasteryStatus,
  getMasteryDotClass,
} from '@/lib/clinicalTaxonomy';

export default function AktRevisionPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>({});
  const [activeTab, setActiveTab] = useState<'reviewing' | 'not_started' | 'confident'>(
    'reviewing'
  );

  useEffect(() => {
    let active = true;
    fetchAllDocuments().then((docs) => {
      if (active && Array.isArray(docs)) setDocuments(docs);
    });
    setMasteryMap(getAllMasteryMap());
    const onUpdate = () => setMasteryMap(getAllMasteryMap());
    window.addEventListener('gp:mastery_updated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('gp:mastery_updated', onUpdate);
    };
  }, []);

  const presentations = useMemo(() => {
    return documents
      .filter((d) => !d.is_archived && d.parent_id === GP_HUB_ID)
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
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400">
            <GraduationCap className="w-4 h-4" />
            AKT Revision Tracker
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Exam Progress &amp; Review Queue
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-400 mt-1">
            Every topic opens straight into AKT Mode with cut-offs, traps, and active recall cards.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Syllabus Mastery
            </div>
            <div className="text-2xl font-bold text-[#0F766E] dark:text-teal-400 mt-1">
              {pct}%
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
              <div
                className="h-full bg-[#0F766E] dark:bg-teal-400 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <button
            onClick={() => setActiveTab('confident')}
            className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 text-left hover:border-emerald-400 transition"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confident
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {counts.confident}
            </div>
            <div className="text-xs text-slate-500 mt-1">of {counts.total} topics</div>
          </button>

          <button
            onClick={() => setActiveTab('reviewing')}
            className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 text-left hover:border-amber-400 transition"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Clock className="w-3.5 h-3.5" />
              Reviewing
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {counts.reviewing}
            </div>
            <div className="text-xs text-slate-500 mt-1">in active revision</div>
          </button>

          <button
            onClick={() => setActiveTab('not_started')}
            className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 text-left hover:border-slate-400 transition"
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Circle className="w-3.5 h-3.5" />
              Not started
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {counts.not_started}
            </div>
            <div className="text-xs text-slate-500 mt-1">remaining</div>
          </button>
        </div>

        {/* Specialty Progress Bars */}
        <section className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Progress by Specialty
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
            {specialtyStats.map((s) => (
              <div key={s.spec.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {s.spec.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {s.confident}/{s.total} confident
                    {s.reviewing > 0 ? ` · ${s.reviewing} reviewing` : ''}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                  <div
                    className={`h-full ${s.spec.barColorClass} transition-all`}
                    style={{ width: `${s.pct}%` }}
                  />
                  {s.reviewing > 0 && (
                    <div
                      className="h-full bg-amber-300 dark:bg-amber-500/60 transition-all"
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
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-fit">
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
                className={`px-3.5 min-h-[38px] rounded-lg text-[13px] font-medium transition ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-[#131C2E] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {queueItems.length === 0 ? (
            <div className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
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
                  className="bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5 flex items-center gap-3"
                >
                  <SpecialtyIconBox specialtyId={item.specialtyId} size="sm" />
                  <Link
                    href={`/doc/${item.id}?mode=akt`}
                    className="flex-1 min-w-0 group"
                  >
                    <div className="text-[14.5px] font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.specialtyMeta.label}
                    </div>
                  </Link>
                  <button
                    onClick={() => cycleStatus(item.id, item.status)}
                    title="Cycle mastery status"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <span
                      className={`w-3 h-3 rounded-full ring-2 ${getMasteryDotClass(
                        item.status
                      )}`}
                    />
                  </button>
                  <Link
                    href={`/doc/${item.id}?mode=akt`}
                    className="p-1.5 text-slate-400 hover:text-[#0F766E]"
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
