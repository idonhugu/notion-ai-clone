'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  RefreshCw,
  ExternalLink,
  X,
  Sparkles,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MedicalNewsItem } from '@/lib/medicalNews';
import { NewsUpdateModal } from './NewsUpdateModal';

function getSourcePillClass(source: string): string {
  const s = source.toLowerCase();
  if (s.includes('mhra')) {
    return 'bg-[#F8E1E7] text-[#7A3446] border-[#EAC6D0] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]';
  }
  if (s.includes('ukhsa')) {
    return 'bg-[#E0F0FA] text-[#2B5472] border-[#CBE3F2] dark:bg-[#1F2E39] dark:text-[#CFE6F7] dark:border-[#32495A]';
  }
  if (s.includes('bmj')) {
    return 'bg-[#EDE8F8] text-[#4E3F73] border-[#D8CEEE] dark:bg-[#2C263B] dark:text-[#DFD7F5] dark:border-[#463C5E]';
  }
  return 'bg-[#FDF3D7] text-[#6E561C] border-[#EBDBAD] dark:bg-[#362F1E] dark:text-[#F5E5B8] dark:border-[#52462B]';
}

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function MedicalNewsCard() {
  const [items, setItems] = useState<MedicalNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<{
    newsItem: MedicalNewsItem;
    docId: string;
    docTitle: string;
  } | null>(null);

  const loadNews = useCallback(async () => {
    try {
      const res = await fetch('/api/medical-news', { cache: 'no-store' });
      const payload = await res.json();
      setMigrationRequired(Boolean(payload?.migrationRequired));
      setItems(Array.isArray(payload?.items) ? payload.items : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/cron/medical-news', { method: 'POST' });
      const payload = await res.json().catch(() => null);
      if (payload?.migrationRequired) {
        setMigrationRequired(true);
        setStatusMessage('Run supabase/migrations/20261230_medical_news.sql first.');
        return;
      }
      if (!res.ok) {
        setStatusMessage(payload?.error || `Refresh failed (HTTP ${res.status})`);
        return;
      }
      const count = Number(payload?.inserted || 0);
      setStatusMessage(
        count > 0
          ? `Added ${count} new UK clinical update${count === 1 ? '' : 's'}.`
          : 'Already up to date.'
      );
      await loadNews();
    } catch (err: any) {
      setStatusMessage(err?.message || 'Refresh failed.');
    } finally {
      setRefreshing(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleDismiss = async (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await fetch('/api/medical-news', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'dismissed' }),
    }).catch(() => {});
  };

  const handleApplied = (newsId: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === newsId ? { ...it, status: 'applied' } : it))
    );
    setStatusMessage('Approved update saved to your presentation.');
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const visibleItems = expanded ? items : items.slice(0, 3);
  const unreadCount = items.filter((i) => i.status === 'unread').length;

  return (
    <section
      aria-label="UK Guideline News"
      className="rounded-2xl border border-[#EBDFC0] dark:border-[#433A26] bg-gradient-to-br from-[#FDF9EE] via-white to-[#F2F8F5] dark:from-[#211E16] dark:via-[#1C2421] dark:to-[#18211D] shadow-[0_2px_12px_rgba(42,51,48,0.04)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[#EFE6CE] dark:border-[#2E3832]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FDF3D7] dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] text-[#6E561C] dark:text-[#F5E5B8] inline-flex items-center justify-center flex-shrink-0">
            <Newspaper className="w-3.5 h-3.5" strokeWidth={1.75} />
          </span>
          <h2 className="font-display text-[13.5px] font-bold text-[#2A3330] dark:text-[#E8EFEC] truncate">
            UK Guideline News
          </h2>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#E6F3EE] dark:bg-[#22332C] text-[#2B5446] dark:text-[#CBE6DA] text-[10.5px] font-semibold tabular-nums">
              {unreadCount} new
            </span>
          )}
          {statusMessage && (
            <span className="hidden sm:inline text-[11.5px] text-[#3D6A58] dark:text-[#98C7B4] truncate">
              · {statusMessage}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          title="Pull latest MHRA, Pulse, UKHSA & BMJ clinical updates"
          aria-label="Refresh UK Guideline News"
          className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[30px] rounded-full bg-white/80 dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] text-[11.5px] font-medium text-[#424D49] dark:text-[#A3B3AC] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] transition disabled:opacity-50 cursor-pointer flex-shrink-0"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin text-[#3D6A58]' : ''}`} strokeWidth={1.75} />
          <span className="hidden sm:inline">{refreshing ? 'Checking…' : 'Refresh'}</span>
        </button>
      </div>

      {/* Body */}
      <div className="divide-y divide-[#F0E9D6] dark:divide-[#26302B]">
        {loading ? (
          <div className="px-4 py-4 flex items-center gap-2 text-[12.5px] text-[#5C6B66] dark:text-[#8E9F98]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7FAF9B]" />
            <span>Checking UK medical radar…</span>
          </div>
        ) : migrationRequired ? (
          <div className="px-4 py-3 text-[12.5px] text-[#6E561C] dark:text-[#F5E5B8]">
            Run{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-black/30 font-mono text-[11.5px]">
              supabase/migrations/20261230_medical_news.sql
            </code>{' '}
            in Supabase SQL Editor to activate the weekly MHRA/Pulse/UKHSA/BMJ radar.
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#5C6B66] dark:text-[#8E9F98]">
            <span>No unread UK guideline alerts right now. Weekly check runs Mondays at 06:00.</span>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="text-[#3D6A58] dark:text-[#98C7B4] font-semibold hover:underline cursor-pointer"
            >
              Check now
            </button>
          </div>
        ) : (
          visibleItems.map((item) => {
            const matched = Array.isArray(item.matched_doc_titles)
              ? item.matched_doc_titles
              : [];
            return (
              <div key={item.id} className="px-4 py-3 flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${getSourcePillClass(
                        item.source
                      )}`}
                    >
                      {item.source}
                    </span>
                    <span className="text-[11px] text-[#6E7D77] dark:text-[#7D9189] tabular-nums">
                      {formatShortDate(item.published_at)}
                    </span>
                    {item.status === 'applied' && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#2B5446] dark:text-[#98C7B4]">
                        <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
                        Applied
                      </span>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[13.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] hover:text-[#3D6A58] dark:hover:text-[#98C7B4] transition inline-flex items-center gap-1 leading-snug"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="w-3 h-3 opacity-50 flex-shrink-0" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDismiss(item.id)}
                    aria-label="Dismiss headline"
                    title="Dismiss"
                    className="p-1 rounded-md text-[#8A9691] hover:text-[#7A3446] hover:bg-[#FDF2F4] dark:hover:bg-[#3A252B] transition cursor-pointer flex-shrink-0"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <p className="text-[12.5px] text-[#424D49] dark:text-[#A3B3AC] leading-snug">
                  {item.summary}
                </p>

                {matched.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {matched.map((m) => (
                      <div key={m.id} className="inline-flex items-center gap-1">
                        <Link
                          href={`/doc/${m.id}`}
                          className="px-2 py-0.5 rounded-full bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] hover:border-[#7FAF9B] text-[11px] font-medium text-[#2A3330] dark:text-[#E8EFEC] transition"
                        >
                          {m.title}
                        </Link>
                        {item.status !== 'applied' && (
                          <button
                            type="button"
                            onClick={() =>
                              setReviewTarget({
                                newsItem: item,
                                docId: m.id,
                                docTitle: m.title,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#C4DDD3] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#355246] text-[11px] font-semibold text-[#2B5446] dark:text-[#CBE6DA] transition cursor-pointer"
                          >
                            <Sparkles className="w-2.5 h-2.5" strokeWidth={2} />
                            Review &amp; Update Notes
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Expand/collapse footer when > 3 headlines */}
      {items.length > 3 && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="w-full py-1.5 px-4 border-t border-[#EFE6CE] dark:border-[#2E3832] text-[11.5px] font-medium text-[#5C6B66] dark:text-[#8E9F98] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] inline-flex items-center justify-center gap-1 transition cursor-pointer"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show fewer
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Show {items.length - 3} more
            </>
          )}
        </button>
      )}

      {reviewTarget && (
        <NewsUpdateModal
          newsItem={reviewTarget.newsItem}
          docId={reviewTarget.docId}
          docTitle={reviewTarget.docTitle}
          onClose={() => setReviewTarget(null)}
          onApplied={handleApplied}
        />
      )}
    </section>
  );
}
