'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  FlaskConical,
  TestTubes,
  FileText,
  Camera,
  MessageSquareText,
  Users,
  FolderOpen,
  ChevronRight,
  Keyboard,
  Lock,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { QuickExternalLinksGrid } from '@/components/QuickExternalLinks';
import { useClinicalTools } from '@/components/ClinicalToolsContext';
import { Document } from '@/lib/types';
import { fetchAllDocuments } from '@/lib/api/documents';
import { GP_HUB_ID, stripEmojis } from '@/lib/clinicalTaxonomy';

function ToolsContent({ documents }: { documents: Document[] }) {
  const {
    openEvidence,
    openInteractions,
    openPathology,
    openPdfGuideline,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
    openShortcuts,
  } = useClinicalTools();

  const tools = [
    {
      title: 'Clinical Evidence',
      desc: 'UK primary care Q&A grounded in NICE CKS, plus bedside clinical calculators.',
      shortcut: '⌘E',
      icon: BookOpen,
      tint: 'bg-teal-50 text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300',
      onClick: openEvidence,
    },
    {
      title: 'Drug Interactions',
      desc: "Stockley's & BNF-aligned interaction checks with clinical severity and monitoring.",
      shortcut: '⌘I',
      icon: FlaskConical,
      tint: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      onClick: openInteractions,
    },
    {
      title: 'Pathology Analyser',
      desc: 'BSG / NICE triage for LFTs (FIB-4), iron studies, CKD/ACR, TFTs, and 1-click filing text.',
      shortcut: 'Path',
      icon: TestTubes,
      tint: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      onClick: openPathology,
    },
    {
      title: 'Guidelines Sync',
      desc: 'Upload PDFs or conference notes and extract updates directly into GP presentations.',
      shortcut: '⌘U',
      icon: FileText,
      tint: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      onClick: () => openPdfGuideline(null),
    },
    {
      title: 'Derm Photos',
      desc: 'Structured lesion descriptor builder and dermatology image review assistant.',
      shortcut: '⌘⇧D',
      icon: Camera,
      tint: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
      onClick: openDermEvidence,
    },
    {
      title: 'Accurx SMS',
      desc: 'Verified patient SMS templates with official NHS, BAD, RCOG & Asthma+Lung UK links.',
      shortcut: 'SMS',
      icon: MessageSquareText,
      tint: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      onClick: openAccurx,
    },
    {
      title: 'Patient Explainer',
      desc: 'Clean visual "turn the screen" diagrams and plain-English explanations for clinic.',
      shortcut: 'View',
      icon: Users,
      tint: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      onClick: openPatientExplainer,
    },
  ];

  const companionDocs = documents.filter(
    (d) => !d.is_archived && !d.parent_id && d.id !== GP_HUB_ID
  );

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Clinic Tools
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-400 mt-1">
            Fast prescribing, pathology triage, and patient communication utilities
          </p>
        </div>
        <button
          onClick={openShortcuts}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-teal-500 transition"
        >
          <Keyboard className="w-4 h-4" />
          Shortcuts
        </button>
      </div>

      {/* Private Trust Guidelines (BUZZ PDFs) Card */}
      <Link
        href="/guidelines"
        className="group bg-white dark:bg-[#131C2E] rounded-xl border border-teal-200/80 dark:border-teal-800/70 shadow-sm hover:border-[#0F766E] hover:shadow-md transition p-4 sm:p-5 flex items-center gap-4"
      >
        <span className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 inline-flex items-center justify-center flex-shrink-0">
          <Lock className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
              Trust Guidelines
            </h2>
            <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              Private
            </span>
          </div>
          <p className="text-[13.5px] text-slate-600 dark:text-slate-400 mt-0.5">
            Upload, tag &amp; browse hospital department PDFs (BUZZ) with ref codes &amp; signed-URL access
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#0F766E] dark:group-hover:text-teal-400 flex-shrink-0" />
      </Link>

      {/* Bento Grid of All 7 Clinical Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.title}
              onClick={tool.onClick}
              className="group bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#0F766E]/60 hover:shadow-md transition p-5 text-left flex flex-col gap-3 min-h-[132px]"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-10 h-10 rounded-xl ${tool.tint} inline-flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  {tool.shortcut}
                </span>
              </div>
              <div>
                <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
                  {tool.title}
                </h2>
                <p className="text-[13.5px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {tool.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick External GP Links (Heidi Pro, Claude, Medwise AI, BNF, NICE CKS / Guidance) */}
      <QuickExternalLinksGrid />

      {/* Companion Resource Pages (One Day Essentials, Leaflets, Admin, Pearls, etc.) */}
      {companionDocs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Folders, Handouts &amp; Study Files
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {companionDocs.map((doc) => (
              <Link
                key={doc.id}
                href={`/doc/${doc.id}`}
                className="group bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#0F766E]/60 transition px-4 py-3.5 min-h-[56px] flex items-center gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center flex-shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </span>
                <span className="text-[14.5px] font-medium text-slate-800 dark:text-slate-100 truncate flex-1 group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
                  {stripEmojis(doc.title) || 'Untitled'}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ToolsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);

  useEffect(() => {
    let active = true;
    fetchAllDocuments().then((docs) => {
      if (active && Array.isArray(docs)) setDocuments(docs);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell onDocumentsLoaded={setDocuments}>
      <ToolsContent documents={documents} />
    </AppShell>
  );
}
