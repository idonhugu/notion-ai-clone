'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FlaskConical,
  TestTubes,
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
import { isHiddenCompanionDoc } from '@/lib/externalLinks';

function ToolsContent({ documents }: { documents: Document[] }) {
  const {
    openInteractions,
    openPathology,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
    openShortcuts,
  } = useClinicalTools();

  const tools = [
    {
      title: 'Drug Interactions',
      desc: "Stockley's & BNF-aligned interaction checks with clinical severity and monitoring.",
      shortcut: '⌘I',
      icon: FlaskConical,
      tint: 'bg-[#EDE8F8] text-[#5B4B85] dark:bg-[#2C263B] dark:text-[#C1B3E8]',
      onClick: openInteractions,
    },
    {
      title: 'Pathology Analyser',
      desc: 'BSG / NICE triage for LFTs (FIB-4), iron studies, CKD/ACR, TFTs, and 1-click filing text.',
      shortcut: 'Path',
      icon: TestTubes,
      tint: 'bg-[#E0F0FA] text-[#2F647B] dark:bg-[#1F2E39] dark:text-[#9CC8E6]',
      onClick: openPathology,
    },
    {
      title: 'Derm Photos',
      desc: 'Structured lesion descriptor builder and dermatology image review assistant.',
      shortcut: '⌘⇧D',
      icon: Camera,
      tint: 'bg-[#FDF3D7] text-[#7A5E22] dark:bg-[#362F1E] dark:text-[#E5CA7E]',
      onClick: openDermEvidence,
    },
    {
      title: 'Accurx SMS',
      desc: 'Verified patient SMS templates with official NHS, BAD, RCOG & Asthma+Lung UK links.',
      shortcut: 'SMS',
      icon: MessageSquareText,
      tint: 'bg-[#E6F3EE] text-[#3D6A58] dark:bg-[#22332C] dark:text-[#98C7B4]',
      onClick: openAccurx,
    },
    {
      title: 'Patient Explainer',
      desc: 'Clean visual "turn the screen" diagrams and plain-English explanations for clinic.',
      shortcut: 'View',
      icon: Users,
      tint: 'bg-[#F8E1E7] text-[#8F4358] dark:bg-[#3A252B] dark:text-[#E8A5B8]',
      onClick: openPatientExplainer,
    },
  ];

  const companionDocs = documents.filter(
    (d) =>
      !d.is_archived &&
      !d.parent_id &&
      d.id !== GP_HUB_ID &&
      !isHiddenCompanionDoc(d.title)
  );

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2A3330] dark:text-[#E8EFEC]">
            Clinic Tools
          </h1>
          <p className="text-[15px] text-[#424D49] dark:text-[#A3B3AC] mt-1">
            Fast prescribing, pathology triage, and patient communication utilities
          </p>
        </div>
        <button
          onClick={openShortcuts}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] text-xs font-medium text-[#424D49] dark:text-[#A3B3AC] hover:border-[#7FAF9B] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] transition cursor-pointer"
        >
          <Keyboard className="w-4 h-4" />
          Shortcuts
        </button>
      </div>

      {/* Private Trust Guidelines (BUZZ PDFs) Card */}
      <Link
        href="/guidelines"
        className="group bg-[#E6F3EE]/65 dark:bg-[#22332C]/80 rounded-2xl border border-[#C4DDD3] dark:border-[#355246] shadow-xs hover:border-[#7FAF9B] hover:shadow-md transition p-4 sm:p-5 flex items-center gap-4"
      >
        <span className="w-11 h-11 rounded-xl bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
          <Lock className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[15.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors">
              Trust Guidelines
            </h2>
            <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-[#1C2421] text-[#2A3330] dark:text-[#CBE6DA] border border-[#C4DDD3] dark:border-[#355246]">
              Private
            </span>
          </div>
          <p className="text-[13.5px] text-[#424D49] dark:text-[#B5C9C0] mt-0.5">
            Upload, tag &amp; browse hospital department PDFs (BUZZ) with ref codes &amp; signed-URL access
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-[#7FAF9B] group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] flex-shrink-0" />
      </Link>

      {/* Bento Grid of Clinical Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.title}
              onClick={tool.onClick}
              className="group bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] hover:border-[#7FAF9B] hover:-translate-y-0.5 transition-all duration-150 p-5 text-left flex flex-col gap-3 min-h-[132px] cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-10 h-10 rounded-xl ${tool.tint} inline-flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F1F6F3] dark:bg-[#222C28] text-[#424D49] dark:text-[#A3B3AC] border border-[#DCE7E2] dark:border-[#2C3833]">
                  {tool.shortcut}
                </span>
              </div>
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors">
                  {tool.title}
                </h2>
                <p className="text-[13.5px] text-[#424D49] dark:text-[#A3B3AC] mt-1 leading-relaxed">
                  {tool.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick External GP Links */}
      <QuickExternalLinksGrid />

      {/* Companion Resource Pages */}
      {companionDocs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#424D49] dark:text-[#A3B3AC]">
            Folders, Handouts &amp; Study Files
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {companionDocs.map((doc) => (
              <Link
                key={doc.id}
                href={`/doc/${doc.id}`}
                className="group bg-white dark:bg-[#1C2421] rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] hover:border-[#7FAF9B] hover:-translate-y-0.5 transition-all duration-150 px-4 py-3.5 min-h-[56px] flex items-center gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-[#F1F6F3] dark:bg-[#222C28] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </span>
                <span className="text-[14.5px] font-medium text-[#2A3330] dark:text-[#E8EFEC] truncate flex-1 group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors">
                  {stripEmojis(doc.title) || 'Untitled'}
                </span>
                <ChevronRight className="w-4 h-4 text-[#7FAF9B]" />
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
