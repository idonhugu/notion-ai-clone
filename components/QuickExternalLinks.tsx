'use client';

import React from 'react';
import {
  Mic,
  Sparkles,
  Stethoscope,
  Pill,
  BookMarked,
  FileCheck2,
  ScanFace,
  Baby,
  ShieldCheck,
  HeartPulse,
  BookOpen,
  Library,
  GraduationCap,
  Award,
  ExternalLink,
} from 'lucide-react';
import {
  EXTERNAL_GP_LINKS,
  EXTERNAL_TOOL_GROUPS,
  ExternalGpLink,
} from '@/lib/externalLinks';

const ICON_MAP = {
  Mic,
  Sparkles,
  Stethoscope,
  Pill,
  BookMarked,
  FileCheck2,
  ScanFace,
  Baby,
  ShieldCheck,
  HeartPulse,
  BookOpen,
  Library,
  GraduationCap,
  Award,
};

function ExternalIcon({
  name,
  className,
}: {
  name: ExternalGpLink['iconName'];
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} />;
}

/**
 * Compact horizontal/wrapped strip for the homepage — strictly limited to the top core tools
 * so the homepage stays uncluttered and presentation cards remain high above the fold.
 */
export function QuickExternalLinksStrip() {
  return (
    <section aria-label="Quick external GP links" className="flex items-center gap-2">
      <span className="hidden md:inline-block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap flex-shrink-0 mr-0.5">
        Quick Links
      </span>
      <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap -mx-3 px-3 sm:mx-0 sm:px-0 py-0.5">
        {EXTERNAL_GP_LINKS.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex-shrink-0 inline-flex items-center gap-1.5 pl-1.5 pr-2.5 min-h-[38px] rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 shadow-xs hover:border-[#0F766E]/60 hover:text-[#0F766E] dark:hover:text-teal-300 text-[12.5px] font-medium text-slate-700 dark:text-slate-200 transition whitespace-nowrap"
          >
            <span
              className={`w-6 h-6 rounded-lg ${link.tintClass} inline-flex items-center justify-center flex-shrink-0`}
            >
              <ExternalIcon name={link.iconName} className="w-3.5 h-3.5" />
            </span>
            <span>{link.label}</span>
            <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#0F766E] dark:group-hover:text-teal-400 transition-colors flex-shrink-0" />
          </a>
        ))}
      </div>
    </section>
  );
}

function ExternalLinkCard({ link }: { link: ExternalGpLink }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group bg-white dark:bg-[#131C2E] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-[#0F766E]/60 hover:shadow-md transition px-4 py-3.5 min-h-[60px] flex items-center gap-3"
    >
      <span
        className={`w-9 h-9 rounded-lg ${link.tintClass} inline-flex items-center justify-center flex-shrink-0`}
      >
        <ExternalIcon name={link.iconName} className="w-[18px] h-[18px]" />
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[14.5px] font-semibold text-slate-900 dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors truncate">
          {link.label}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {link.subtitle}
        </div>
      </div>
      <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E] dark:group-hover:text-teal-400 transition-colors flex-shrink-0" />
    </a>
  );
}

/**
 * Grouped card grids for the /tools page (thumb-friendly 44px+ tap targets on mobile).
 */
export function QuickExternalLinksGrid() {
  return (
    <div className="space-y-7">
      {/* Core Quick Tools */}
      <section aria-label="Core quick external GP links" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Quick External Links
          </h2>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Opens in new tab
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {EXTERNAL_GP_LINKS.map((link) => (
            <ExternalLinkCard key={link.id} link={link} />
          ))}
        </div>
      </section>

      {/* Grouped Clinical Reference / Prescribing / Leaflets / Training */}
      {EXTERNAL_TOOL_GROUPS.map((group) => (
        <section key={group.id} aria-label={group.title} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {group.title}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {group.links.map((link) => (
              <ExternalLinkCard key={link.id} link={link} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
