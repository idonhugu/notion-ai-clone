'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Lock, ArrowRight, Loader2, CheckCircle2, ShieldCheck, KeyRound } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const router = useRouter();

  const performLogin = (u = username, p = password) => {
    setLoading(true);
    setMessage(null);

    const trimmedUser = u.trim().toLowerCase();
    const trimmedPass = p.trim();

    if (trimmedUser === 'laksha' && trimmedPass === '1202') {
      const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
      document.cookie = `notion_admin_session=true; path=/; max-age=31536000; SameSite=Lax${
        isHttps ? '; Secure' : ''
      }`;

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'notion_user',
          JSON.stringify({
            username: 'laksha',
            name: 'Laksha',
            role: 'Admin',
            email: 'laksha@notion.ai',
          })
        );
      }

      setMessage({
        text: 'Access granted. Welcome back, Laksha!',
        type: 'success',
      });

      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 300);
      return;
    }

    setTimeout(() => {
      setMessage({
        text: 'Invalid username or password. Hint: laksha / 1202',
        type: 'error',
      });
      setLoading(false);
    }, 400);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin();
  };

  const handleInstantSignIn = () => {
    setUsername('laksha');
    setPassword('1202');
    performLogin('laksha', '1202');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-[#131C2E] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#0F766E] text-white font-bold text-xl shadow-sm mb-3">
            +
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center justify-center gap-2">
            GP Clinic &amp; AKT
          </h1>
          <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-1">
            Sign in to access UK clinical presentations and revision tools
          </p>
        </div>

        {/* Status Message */}
        {message && (
          <div
            className={`mb-5 p-3 rounded-lg text-xs flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="laksha"
                autoComplete="username"
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-[#0F766E] transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••"
                autoComplete="current-password"
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-[#0F766E] transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 min-h-[44px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* One-Tap Sign In Helper for Mobile & Desktop */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center space-y-2">
          <button
            type="button"
            onClick={handleInstantSignIn}
            disabled={loading}
            className="w-full py-2.5 px-4 min-h-[44px] rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-[#0F766E] dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Quick Access as Laksha</span>
          </button>
        </div>
      </div>
    </div>
  );
}
