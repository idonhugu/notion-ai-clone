'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Lock,
  Upload,
  Search,
  FileText,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  CalendarClock,
  Tag,
  LogOut,
  X,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { AppShell } from '@/components/AppShell';
import { TrustGuidelineUploadModal } from '@/components/TrustGuidelineUploadModal';
import { createClient } from '@/lib/supabase/client';
import {
  TRUST_DEPARTMENTS,
  TrustGuideline,
  formatReviewDate,
  isReviewOverdue,
} from '@/lib/trustGuidelines';

export default function TrustGuidelinesPage() {
  const supabase = useMemo(() => createClient(), []);
  const hasPublicAnonKey = Boolean(supabase);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Sign-in form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Guidelines state
  const [guidelines, setGuidelines] = useState<TrustGuideline[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Track Supabase Auth session cleanly
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (active) {
        setSession(data.session || null);
        setAuthLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, nextSession: Session | null) => {
        if (active) {
          setSession(nextSession || null);
        }
      }
    );

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const fetchGuidelines = useCallback(async (accessToken: string) => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await fetch('/api/trust-guidelines', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not load Trust Guidelines.');
      }
      setGuidelines(Array.isArray(payload.guidelines) ? payload.guidelines : []);
    } catch (err: any) {
      setListError(err?.message || 'Could not load Trust Guidelines.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.access_token) {
      fetchGuidelines(session.access_token);
    } else {
      setGuidelines([]);
    }
  }, [session?.access_token, fetchGuidelines]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setPassword('');
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Sign in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setGuidelines([]);
  };

  const handleOpenGuideline = async (item: TrustGuideline) => {
    if (!session?.access_token) return;
    setOpeningId(item.id);
    setListError(null);
    try {
      const res = await fetch(`/api/trust-guidelines/${item.id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      const payload = await res.json();
      if (!res.ok || !payload?.signedUrl) {
        throw new Error(payload?.error || 'Could not create signed link.');
      }
      window.open(payload.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setListError(err?.message || 'Failed to open PDF.');
    } finally {
      setOpeningId(null);
    }
  };

  const handleDeleteGuideline = async (item: TrustGuideline) => {
    if (!session?.access_token) return;
    if (!window.confirm(`Delete "${item.title}" permanently from Trust Guidelines?`)) {
      return;
    }
    setDeletingId(item.id);
    setListError(null);
    try {
      const res = await fetch(`/api/trust-guidelines/${item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Delete failed.');
      }
      setGuidelines((prev) => prev.filter((g) => g.id !== item.id));
    } catch (err: any) {
      setListError(err?.message || 'Failed to delete PDF.');
    } finally {
      setDeletingId(null);
    }
  };

  const deptCounts = useMemo(() => {
    const map: Record<string, number> = { All: guidelines.length };
    for (const g of guidelines) {
      map[g.department] = (map[g.department] || 0) + 1;
    }
    return map;
  }, [guidelines]);

  const filteredGuidelines = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guidelines.filter((g) => {
      if (selectedDept !== 'All' && g.department !== selectedDept) return false;
      if (!q) return true;
      return `${g.title} ${g.department} ${g.ref_code || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [guidelines, selectedDept, query]);

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#424D49] dark:text-[#A3B3AC] hover:text-[#3D6A58] dark:hover:text-[#98C7B4] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Tools
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C8DED5] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
                <Lock className="w-4 h-4" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#2A3330] dark:text-[#E8EFEC] leading-tight">
                  Trust Guidelines
                </h1>
                <p className="text-[13.5px] text-[#424D49] dark:text-[#A3B3AC]">
                  Private hospital department PDFs (BUZZ) · authenticated signed-URL access
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 self-start">
            <a
              href="https://buzz.westhertshospitals.nhs.uk/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-white dark:bg-[#1C2421] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] hover:border-[#7FAF9B] hover:text-[#3D6A58] dark:hover:text-[#98C7B4] transition whitespace-nowrap"
              title="Open West Herts Trust Guidelines (BUZZ) in a new tab"
            >
              <span>West Herts BUZZ</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>

            {session && (
              <>
                <button
                  onClick={() => setIsUploadOpen(true)}
                  className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-sm font-semibold shadow-xs transition cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" />
                  Upload PDF
                </button>
                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-white dark:bg-[#1C2421] text-xs font-medium text-[#424D49] dark:text-[#A3B3AC] hover:border-[#D792A6] hover:text-[#8F4358] transition cursor-pointer"
                  title={`Signed in as ${session.user.email || 'user'}`}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Auth Loading */}
        {authLoading && (
          <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#DCE7E2] dark:border-[#2C3833] p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#7FAF9B]" />
          </div>
        )}

        {/* Setup Notice (if NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured yet) */}
        {!authLoading && !hasPublicAnonKey && (
          <section className="bg-[#FDF3D7]/60 dark:bg-[#362F1E]/60 rounded-2xl border border-[#EBDBAD] dark:border-[#52462B] border-l-4 border-l-[#D6B869] shadow-xs p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#2A3330] dark:text-[#F5E5B8]">
              <ShieldCheck className="w-5 h-5 text-[#7A5E22] dark:text-[#E8CE82]" />
              <h2 className="text-[16px] font-bold">
                Supabase Auth Configuration Required
              </h2>
            </div>
            <p className="text-[14.5px] text-[#424D49] dark:text-[#D5C392] leading-relaxed">
              Trust Guidelines are strictly protected with Row-Level Security (RLS) so no
              secret key is ever sent to the browser. To unlock private uploads and viewing:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-[14px] text-[#2A3330] dark:text-[#E8DCBA]">
              <li>
                Run{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#1C2421] text-xs font-mono">
                  supabase/migrations/20261230_trust_guidelines.sql
                </code>{' '}
                in <strong>Supabase Dashboard → SQL Editor</strong>.
              </li>
              <li>
                Add your <strong>Publishable / Anon key</strong> as{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#1C2421] text-xs font-mono">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{' '}
                in <code>.env.local</code> and Vercel Environment Variables.
              </li>
              <li>
                Create your login user under{' '}
                <strong>Supabase Dashboard → Authentication → Users</strong>.
              </li>
            </ol>
          </section>
        )}

        {/* Authenticated Sign-In Card */}
        {!authLoading && hasPublicAnonKey && !session && (
          <section className="max-w-md mx-auto bg-white dark:bg-[#1C2421] rounded-2xl border border-[#DCE7E2] dark:border-[#2C3833] shadow-xs p-6 sm:p-7 space-y-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D6A58] dark:text-[#98C7B4]">
                <ShieldCheck className="w-4 h-4" />
                Private RLS-Protected Vault
              </div>
              <h2 className="text-lg font-bold text-[#2A3330] dark:text-[#E8EFEC]">
                Sign in to Trust Guidelines
              </h2>
              <p className="text-xs text-[#424D49] dark:text-[#A3B3AC]">
                Use your Supabase Auth email &amp; password to browse or upload hospital PDFs.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label
                  htmlFor="tg-email"
                  className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1"
                >
                  Email
                </label>
                <input
                  id="tg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-sm text-[#2A3330] dark:text-[#E8EFEC] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
                />
              </div>

              <div>
                <label
                  htmlFor="tg-password"
                  className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1"
                >
                  Password
                </label>
                <input
                  id="tg-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-sm text-[#2A3330] dark:text-[#E8EFEC] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
                />
              </div>

              {authError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F8E1E7]/70 dark:bg-[#3A252B] border border-[#EAC6D0] dark:border-[#57353F] text-xs text-[#8F4358] dark:text-[#F4CFD9]">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full min-h-[44px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-sm font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" />
                    Unlock Guidelines
                  </>
                )}
              </button>
            </form>
          </section>
        )}

        {/* Authenticated Guidelines Browser */}
        {!authLoading && session && (
          <div className="space-y-4">
            {/* Search Input + Full A–Z Department Filter Dropdown */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 flex items-center bg-white dark:bg-[#1C2421] rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] shadow-xs focus-within:border-[#7FAF9B] focus-within:ring-4 focus-within:ring-[#7FAF9B]/15 transition">
                <Search className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4] ml-3.5 flex-shrink-0" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, department, or ref code (e.g. WHHT:MM001)..."
                  className="w-full min-h-[48px] px-3 pr-10 bg-transparent text-[15px] text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] outline-none"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 p-1.5 rounded-lg text-[#5C6B66] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                aria-label="Filter by department"
                className="sm:w-64 min-h-[48px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-white dark:bg-[#1C2421] shadow-xs text-[14px] text-[#2A3330] dark:text-[#E8EFEC] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
              >
                <option value="All">All Departments ({guidelines.length})</option>
                {TRUST_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept} {deptCounts[dept] ? `(${deptCounts[dept]})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Department Filter Pills (shows All, active department, and departments with PDFs) */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
              {(['All', ...TRUST_DEPARTMENTS] as const).map((dept) => {
                const count = deptCounts[dept] || 0;
                const active = selectedDept === dept;
                if (dept !== 'All' && !active && count === 0) {
                  return null;
                }
                return (
                  <button
                    key={dept}
                    onClick={() => setSelectedDept(active && dept !== 'All' ? 'All' : dept)}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#E6F3EE] text-[#2A3330] border-[#7FAF9B] dark:bg-[#22332C] dark:text-[#E8EFEC] dark:border-[#7FAF9B] shadow-xs font-semibold'
                        : 'bg-white dark:bg-[#1C2421] text-[#424D49] dark:text-[#A3B3AC] border-[#DCE7E2] dark:border-[#2C3833] hover:border-[#7FAF9B]'
                    }`}
                  >
                    <span>{dept}</span>
                    <span
                      className={`text-[10.5px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? 'bg-white/80 text-[#2A3330] dark:bg-[#141A18]/50 dark:text-[#CBE6DA]'
                          : 'bg-[#F1F6F3] dark:bg-[#222C28] text-[#424D49] dark:text-[#A3B3AC]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {listError && (
              <div className="flex items-start gap-2 p-3.5 rounded-xl bg-[#F8E1E7]/70 dark:bg-[#3A252B] border border-[#EAC6D0] dark:border-[#57353F] text-xs text-[#8F4358] dark:text-[#F4CFD9]">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{listError}</span>
              </div>
            )}

            {/* Guidelines List */}
            {listLoading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[74px] rounded-xl bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredGuidelines.length === 0 ? (
              <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-dashed border-[#BBD1C7] dark:border-[#355246] p-10 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                  <FileText className="w-5 h-5" />
                </div>
                <p className="text-[15px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  {guidelines.length === 0
                    ? 'No Trust Guidelines uploaded yet'
                    : 'No guidelines match your search'}
                </p>
                <p className="text-sm text-[#424D49] dark:text-[#A3B3AC]">
                  {guidelines.length === 0
                    ? 'Drop a BUZZ department PDF to store it privately with ref code & review date.'
                    : 'Try clearing the search query or switching department filter.'}
                </p>
                {guidelines.length === 0 && (
                  <button
                    onClick={() => setIsUploadOpen(true)}
                    className="mt-2 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:text-[#E8EFEC] text-sm font-semibold transition cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" />
                    Upload First PDF
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredGuidelines.map((item) => {
                  const formattedReview = formatReviewDate(item.review_date);
                  const overdue = isReviewOverdue(item.review_date);
                  const isOpening = openingId === item.id;
                  const isDeleting = deletingId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="group bg-white dark:bg-[#1C2421] rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] hover:border-[#7FAF9B] hover:-translate-y-0.5 transition-all duration-150 px-4 py-3.5 flex items-center gap-3.5"
                    >
                      <button
                        onClick={() => handleOpenGuideline(item)}
                        disabled={isOpening}
                        className="flex-1 min-w-0 flex items-start gap-3 text-left cursor-pointer"
                      >
                        <span className="w-10 h-10 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0 mt-0.5">
                          {isOpening ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] group-hover:text-[#3D6A58] dark:group-hover:text-[#98C7B4] transition-colors leading-snug">
                            {item.title}
                          </div>
                          <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EDE8F8] dark:bg-[#2C263B] text-[#2A3330] dark:text-[#DFD7F5] border border-[#D8CEEE] dark:border-[#463C5E]">
                              {item.department}
                            </span>

                            {item.ref_code && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[#E0F0FA] dark:bg-[#1F2E39] text-[#2A3330] dark:text-[#CFE6F7] border border-[#C1DDF0] dark:border-[#32495A]">
                                <Tag className="w-2.5 h-2.5" />
                                {item.ref_code}
                              </span>
                            )}

                            {formattedReview && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                  overdue
                                    ? 'bg-[#FDF3D7] dark:bg-[#362F1E] text-[#2A3330] dark:text-[#F5E5B8] border-[#EBDBAD] dark:border-[#52462B]'
                                    : 'bg-[#F1F6F3] dark:bg-[#222C28] text-[#424D49] dark:text-[#A3B3AC] border-[#DCE7E2] dark:border-[#2C3833]'
                                }`}
                              >
                                <CalendarClock className="w-2.5 h-2.5" />
                                Review: {formattedReview}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleOpenGuideline(item)}
                          disabled={isOpening}
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#5C6B66] hover:text-[#3D6A58] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] transition cursor-pointer"
                          title="Open PDF in new tab (signed link)"
                          aria-label={`Open ${item.title}`}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGuideline(item)}
                          disabled={isDeleting}
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#7D8C87] hover:text-[#8F4358] hover:bg-[#F8E1E7]/70 dark:hover:bg-[#3A252B] transition cursor-pointer"
                          title="Delete guideline"
                          aria-label={`Delete ${item.title}`}
                        >
                          {isDeleting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Upload PDF Modal */}
      {session?.access_token && (
        <TrustGuidelineUploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          accessToken={session.access_token}
          defaultDepartment={selectedDept}
          onUploaded={(newItem) => {
            setGuidelines((prev) => [newItem, ...prev]);
          }}
        />
      )}
    </AppShell>
  );
}
