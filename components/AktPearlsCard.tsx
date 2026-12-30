'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Loader2,
  Lock,
  NotebookPen,
  AlertCircle,
} from 'lucide-react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

interface AktPearl {
  id: string;
  document_id: string;
  note: string;
  created_at: string;
}

interface AktPearlsCardProps {
  documentId: string;
  documentTitle: string;
}

export function AktPearlsCard({ documentId, documentTitle }: AktPearlsCardProps) {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [pearls, setPearls] = useState<AktPearl[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }: { data: { session: Session | null } }) => {
        if (active) {
          setSession(data.session || null);
          setAuthReady(true);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, nextSession: Session | null) => {
        if (active) setSession(nextSession || null);
      }
    );

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const loadPearls = useCallback(
    async (accessToken: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/akt-pearls?document_id=${encodeURIComponent(documentId)}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: 'no-store',
          }
        );
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Could not load pearls.');
        }
        setPearls(Array.isArray(payload.pearls) ? payload.pearls : []);
      } catch (err: any) {
        setError(err?.message || 'Could not load pearls.');
      } finally {
        setLoading(false);
      }
    },
    [documentId]
  );

  useEffect(() => {
    if (session?.access_token) {
      loadPearls(session.access_token);
    } else {
      setPearls([]);
    }
  }, [session?.access_token, loadPearls]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !session?.access_token) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/akt-pearls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ document_id: documentId, note: text }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.pearl) {
        throw new Error(payload?.error || 'Could not save reminder.');
      }
      setPearls((prev) => [payload.pearl as AktPearl, ...prev]);
      setDraft('');
    } catch (err: any) {
      setError(err?.message || 'Could not save reminder.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!session?.access_token) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/akt-pearls?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || 'Could not delete reminder.');
      }
      setPearls((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Could not delete reminder.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="bg-white dark:bg-[#1C2421] rounded-xl shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 sm:px-5 py-3.5 min-h-[52px] flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <NotebookPen className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4] flex-shrink-0" />
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white truncate">
            My AKT Pearls &amp; Weak Spots
          </h2>
          {pearls.length > 0 && (
            <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {pearls.length}
            </span>
          )}
        </div>
        <span className="text-slate-400 flex-shrink-0">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          {!authReady ? (
            <div className="py-2 text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Checking session...
            </div>
          ) : !session ? (
            <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                Sign in with Supabase Auth to save private mistake reminders for{' '}
                {documentTitle}.
              </span>
              <Link
                href="/guidelines"
                className="text-xs font-semibold text-[#3D6A58] dark:text-[#98C7B4] hover:underline whitespace-nowrap"
              >
                Sign in →
              </Link>
            </div>
          ) : (
            <>
              <form onSubmit={handleSave} className="flex items-center gap-2 pt-1.5">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={500}
                  placeholder="1-line reminder from a wrong question..."
                  aria-label="Add a 1-line AKT pearl or weak spot"
                  className="flex-1 min-h-[42px] px-3 rounded-lg bg-slate-100/80 dark:bg-slate-800/60 text-[14px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-teal-500/25 transition"
                />
                <button
                  type="submit"
                  disabled={saving || !draft.trim()}
                  className="inline-flex items-center gap-1 px-3.5 min-h-[42px] rounded-lg bg-[#3D6A58] hover:bg-[#2F5647] dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition disabled:opacity-45 flex-shrink-0 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Save
                </button>
              </form>

              {error && (
                <div className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="py-2 text-xs text-slate-400 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading your reminders...
                </div>
              ) : pearls.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 py-1">
                  No reminders saved for this topic yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {pearls.map((p) => (
                    <li
                      key={p.id}
                      className="py-2.5 flex items-start justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] text-slate-800 dark:text-slate-100 leading-snug">
                          {p.note}
                        </p>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {new Date(p.created_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        disabled={deletingId === p.id}
                        className="p-1.5 rounded-md text-slate-300 dark:text-slate-600 hover:text-red-600 dark:hover:text-red-400 transition flex-shrink-0 cursor-pointer"
                        aria-label="Delete reminder"
                        title="Delete reminder"
                      >
                        {deletingId === p.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
