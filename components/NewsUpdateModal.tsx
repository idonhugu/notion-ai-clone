'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { MedicalNewsItem } from '@/lib/medicalNews';
import { SummarySheetData } from '@/lib/summarySheet';

interface DiffChange {
  section: string;
  action: 'add' | 'update';
  before?: string | null;
  after: string;
}

interface ProposalPayload {
  news: MedicalNewsItem;
  docTitle: string;
  change_summary: string[];
  changes: DiffChange[];
  updated_content: any[] | null;
  updated_summary_sheet: SummarySheetData | null;
}

interface NewsUpdateModalProps {
  newsItem: MedicalNewsItem;
  docId: string;
  docTitle: string;
  onClose: () => void;
  onApplied: (newsId: string, docId: string) => void;
}

export function NewsUpdateModal({
  newsItem,
  docId,
  docTitle,
  onClose,
  onApplied,
}: NewsUpdateModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalPayload | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch('/api/medical-news/propose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newsId: newsItem.id, docId }),
    })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) {
          throw new Error(j?.error || `HTTP ${r.status}: Could not draft update.`);
        }
        return j as ProposalPayload;
      })
      .then((data) => {
        if (active) setProposal(data);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Failed to draft proposed update.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [newsItem.id, docId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !applying) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [applying, onClose]);

  const handleApprove = async () => {
    if (!proposal) return;
    setApplying(true);
    setError(null);
    try {
      const res = await fetch('/api/medical-news/propose', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newsId: newsItem.id,
          docId,
          updated_content: proposal.updated_content,
          updated_summary_sheet: proposal.updated_summary_sheet,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || `HTTP ${res.status}: Could not apply update.`);
      }
      onApplied(newsItem.id, docId);
      onClose();
      router.push(`/doc/${docId}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to save update.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2A3330]/25 dark:bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Review guideline update for ${docTitle}`}
      onClick={() => !applying && onClose()}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_20px_60px_rgba(42,51,48,0.18)] max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4EDE8] dark:border-[#2A3631] bg-[#FDF9EE] dark:bg-[#242016] flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#FDF3D7] dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] text-[#6E561C] dark:text-[#F5E5B8]">
                {newsItem.source}
              </span>
              <span className="text-[11.5px] text-[#5C6B66] dark:text-[#8E9F98]">
                Proposed update for <strong className="text-[#2A3330] dark:text-[#E8EFEC]">{docTitle}</strong>
              </span>
            </div>
            <h2 className="font-display text-[15.5px] font-bold text-[#2A3330] dark:text-[#E8EFEC] leading-snug">
              {newsItem.title}
            </h2>
          </div>
          <button
            type="button"
            disabled={applying}
            onClick={onClose}
            aria-label="Close review modal"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C6B66] hover:bg-white/70 dark:hover:bg-[#2C281D] transition cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#7FAF9B]" />
              <p className="font-display text-[14.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                Drafting exact diff for Full Notes &amp; Summary Sheet…
              </p>
              <p className="text-[12.5px] text-[#5C6B66] dark:text-[#8E9F98]">
                Your live notes will not change until you approve.
              </p>
            </div>
          ) : error && !proposal ? (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-[13px] text-[#7A3446] dark:text-[#F4CFD9]">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          ) : proposal ? (
            <>
              {proposal.change_summary.length > 0 && (
                <div className="rounded-xl bg-[#E6F3EE]/70 dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] p-3.5 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#2B5446] dark:text-[#98C7B4] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                    What changes
                  </div>
                  <ul className="space-y-1 text-[13px] text-[#2A3330] dark:text-[#E8EFEC]">
                    {proposal.change_summary.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7FAF9B] mt-1.5 flex-shrink-0" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {proposal.changes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B66] dark:text-[#8E9F98]">
                    Proposed Diff
                  </div>
                  {proposal.changes.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] overflow-hidden text-[13px]"
                    >
                      <div className="px-3 py-1.5 bg-[#F8FAF9] dark:bg-[#171E1B] border-b border-[#E4EDE8] dark:border-[#2A3631] flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                          {c.section}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            c.action === 'update'
                              ? 'bg-[#FDF3D7] text-[#6E561C] dark:bg-[#362F1E] dark:text-[#F5E5B8]'
                              : 'bg-[#E6F3EE] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                          }`}
                        >
                          {c.action === 'update' ? 'Update' : 'Add'}
                        </span>
                      </div>
                      <div className="p-3 space-y-2">
                        {c.before && (
                          <div className="px-2.5 py-1.5 rounded-lg bg-[#FDF2F4] dark:bg-[#2E1E22] text-[#7A3446] dark:text-[#F4CFD9] line-through decoration-[#C97B92]/60 text-[12.5px]">
                            {c.before}
                          </div>
                        )}
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#E6F3EE]/80 dark:bg-[#22332C] text-[#2A3330] dark:text-[#E8EFEC] flex items-start gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4] mt-0.5 flex-shrink-0" />
                          <span>{c.after}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5C6B66] dark:text-[#8E9F98] pt-1">
                <span>
                  Will update:{' '}
                  <strong className="text-[#2A3330] dark:text-[#E8EFEC]">
                    {proposal.updated_content ? 'Full Notes' : ''}
                    {proposal.updated_content && proposal.updated_summary_sheet ? ' + ' : ''}
                    {proposal.updated_summary_sheet ? 'Summary Sheet' : ''}
                  </strong>
                </span>
                <span className="opacity-40">&middot;</span>
                <a
                  href={newsItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#3D6A58] dark:text-[#98C7B4] hover:underline"
                >
                  Read original alert
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-xs text-[#7A3446] dark:text-[#F4CFD9]">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E4EDE8] dark:border-[#2A3631] bg-[#F8FAF9] dark:bg-[#171E1B] flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={applying}
            onClick={onClose}
            className="px-4 min-h-[40px] rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] text-[13px] font-medium text-[#424D49] dark:text-[#A3B3AC] hover:bg-white dark:hover:bg-[#1C2421] transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              loading ||
              applying ||
              !proposal ||
              (!proposal.updated_content && !proposal.updated_summary_sheet)
            }
            onClick={handleApprove}
            className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-[13px] font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            {applying ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#3D6A58]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            )}
            <span>{applying ? 'Saving…' : 'Approve & Save Update'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
