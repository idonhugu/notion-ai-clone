'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  ArrowRight,
  FlaskConical,
  TestTubes,
  Camera,
  MessageSquareText,
  Users,
  FolderOpen,
  Plus,
} from 'lucide-react';
import { Document } from '@/lib/types';
import {
  GP_HUB_ID,
  classifySpecialty,
  getSpecialtyMeta,
  matchesPresentationSearch,
  stripEmojis,
  getAllMasteryMap,
  getMasteryDotClass,
} from '@/lib/clinicalTaxonomy';
import { SpecialtyIconBox } from './SpecialtyIcon';
import { useClinicalTools } from './ClinicalToolsContext';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  documents: Document[];
}

const ABBR_CHIPS = ['HTN', 'GORD', 'PMR', 'UTI', '2WW', 'AF', 'COPD', 'CKD', 'IBD'];

export function SearchOverlay({ isOpen, onClose, documents }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const {
    openInteractions,
    openPathology,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
  } = useClinicalTools();

  const masteryMap = useMemo(() => (isOpen ? getAllMasteryMap() : {}), [isOpen]);

  const tools = useMemo(
    () => [
      {
        id: 'tool-new-pres',
        title: '+ New Presentation',
        sub: 'Generate UK-guideline notes & 5-panel Summary Sheet',
        icon: Plus,
        action: () => window.dispatchEvent(new CustomEvent('gp:open_new_presentation')),
      },
      { id: 'tool-int', title: 'Drug Interactions', sub: "Stockley's / BNF interaction checker", icon: FlaskConical, action: openInteractions },
      { id: 'tool-path', title: 'Pathology Analyser', sub: 'LFTs, FIB-4, iron, CKD, TFT triage', icon: TestTubes, action: openPathology },
      { id: 'tool-derm', title: 'Derm Photos', sub: 'Lesion description & photo review', icon: Camera, action: openDermEvidence },
      { id: 'tool-sms', title: 'Accurx SMS', sub: 'Ready-to-copy templates & NHS PILs', icon: MessageSquareText, action: openAccurx },
      { id: 'tool-exp', title: 'Patient Explainer', sub: 'Visual "turn the screen" handouts', icon: Users, action: openPatientExplainer },
    ],
    [openInteractions, openPathology, openDermEvidence, openAccurx, openPatientExplainer]
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tools.slice(0, 4);
    return tools.filter(
      (t) => t.title.toLowerCase().includes(q) || t.sub.toLowerCase().includes(q)
    );
  }, [query, tools]);

  const presentations = useMemo(() => {
    const active = documents.filter((d) => !d.is_archived && d.parent_id === GP_HUB_ID);
    const matches = active.filter((d) => {
      const spec = classifySpecialty(d.title);
      const meta = getSpecialtyMeta(spec);
      return matchesPresentationSearch(d.title, meta.label, query);
    });
    return matches.slice(0, query.trim() ? 30 : 12);
  }, [documents, query]);

  const resourceDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tops = documents.filter(
      (d) => !d.is_archived && !d.parent_id && d.id !== GP_HUB_ID
    );
    if (!q) return tops.slice(0, 4);
    return tops.filter((d) => stripEmojis(d.title).toLowerCase().includes(q));
  }, [documents, query]);

  const flatItems = useMemo(() => {
    const list: Array<{ type: 'pres' | 'tool' | 'note'; id: string; run: () => void }> = [];
    presentations.forEach((p) =>
      list.push({
        type: 'pres',
        id: p.id,
        run: () => {
          onClose();
          router.push(`/doc/${p.id}`);
        },
      })
    );
    filteredTools.forEach((t) =>
      list.push({
        type: 'tool',
        id: t.id,
        run: () => {
          onClose();
          t.action();
        },
      })
    );
    resourceDocs.forEach((d) =>
      list.push({
        type: 'note',
        id: d.id,
        run: () => {
          onClose();
          router.push(`/doc/${d.id}`);
        },
      })
    );
    return list;
  }, [presentations, filteredTools, resourceDocs, onClose, router]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, Math.max(0, flatItems.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && flatItems[selectedIdx]) {
        e.preventDefault();
        flatItems[selectedIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, flatItems, selectedIdx, onClose]);

  if (!isOpen) return null;

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2A3330]/15 dark:bg-black/60 backdrop-blur-md flex items-start justify-center pt-[8vh] px-3 sm:px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search presentations, drugs, or 2WW criteria"
    >
      <div
        className="w-full max-w-2xl bg-white/95 dark:bg-[#1C2421]/95 backdrop-blur-sm rounded-2xl shadow-[0_20px_60px_rgba(42,51,48,0.16)] border border-[#E4EDE8] dark:border-[#2A3631] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#DCE7E2] dark:border-[#2C3833]">
          <Search className="w-5 h-5 text-[#3D6A58] dark:text-[#98C7B4] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search presentation, drug, or 2WW criteria..."
            className="flex-1 bg-transparent text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none min-h-[36px]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border border-[#DCE7E2] dark:border-[#2C3833]"
          >
            Esc
          </button>
        </div>

        {/* Abbreviation Quick Chips */}
        {!query && (
          <div className="flex items-center gap-1.5 px-4 py-2.5 overflow-x-auto no-scrollbar border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide mr-1 flex-shrink-0">
              Try:
            </span>
            {ABBR_CHIPS.map((abbr) => (
              <button
                key={abbr}
                onClick={() => setQuery(abbr)}
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-[#DCE7E2] dark:border-[#2C3833] text-slate-700 dark:text-slate-200 hover:border-[#7FAF9B] hover:text-[#3D6A58] dark:hover:text-teal-300 transition flex-shrink-0"
              >
                {abbr}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="max-h-[62vh] overflow-y-auto p-2 space-y-3">
          {presentations.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Presentations ({presentations.length})
              </div>
              <div className="space-y-0.5">
                {presentations.map((doc) => {
                  runningIndex++;
                  const idx = runningIndex;
                  const specId = classifySpecialty(doc.title);
                  const meta = getSpecialtyMeta(specId);
                  const mastery = masteryMap[doc.id] || 'not_started';
                  const isActive = idx === selectedIdx;
                  return (
                    <button
                      key={doc.id}
                      onClick={() => {
                        onClose();
                        router.push(`/doc/${doc.id}`);
                      }}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 min-h-[48px] rounded-xl text-left transition ${
                        isActive
                          ? 'bg-[#E6F3EE]/85 dark:bg-[#22332C] text-teal-950 dark:text-teal-50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <SpecialtyIconBox specialtyId={specId} size="sm" />
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <span className="text-[14.5px] font-medium text-[#2A3330] dark:text-[#E8EFEC] truncate">
                          {stripEmojis(doc.title)}
                        </span>
                        <span
                          className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-medium whitespace-nowrap flex-shrink-0 ${meta.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColorClass}`} />
                          {meta.label}
                        </span>
                      </div>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ring-2 flex-shrink-0 ${getMasteryDotClass(
                          mastery
                        )}`}
                      />
                      <ArrowRight className="w-4 h-4 text-[#7FAF9B] flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredTools.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Clinic Tools
              </div>
              <div className="space-y-0.5">
                {filteredTools.map((tool) => {
                  runningIndex++;
                  const idx = runningIndex;
                  const Icon = tool.icon;
                  const isActive = idx === selectedIdx;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => {
                        onClose();
                        tool.action();
                      }}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 min-h-[46px] rounded-xl text-left transition ${
                        isActive
                          ? 'bg-[#E6F3EE]/85 dark:bg-[#22332C]'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] font-medium text-slate-900 dark:text-slate-100 truncate">
                          {tool.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {tool.sub}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {resourceDocs.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Notes & Files
              </div>
              <div className="space-y-0.5">
                {resourceDocs.map((doc) => {
                  runningIndex++;
                  const idx = runningIndex;
                  const isActive = idx === selectedIdx;
                  return (
                    <button
                      key={doc.id}
                      onClick={() => {
                        onClose();
                        router.push(`/doc/${doc.id}`);
                      }}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 min-h-[44px] rounded-xl text-left transition ${
                        isActive
                          ? 'bg-[#E6F3EE]/85 dark:bg-[#22332C]'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
                        <FolderOpen className="w-4 h-4" />
                      </div>
                      <div className="text-[14px] font-medium text-slate-800 dark:text-slate-200 truncate flex-1">
                        {stripEmojis(doc.title)}
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {presentations.length === 0 &&
            filteredTools.length === 0 &&
            resourceDocs.length === 0 && (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No matches for &ldquo;{query}&rdquo;. Try an abbreviation like HTN, GORD, PMR, UTI, or 2WW.
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
