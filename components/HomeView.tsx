'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { CLINICAL_TOOLS } from '@/lib/clinicalToolNav';
import { useModKey } from '@/lib/useModKey';
import { useToolActions } from './useToolActions';
import { useWorkspace } from './WorkspaceContext';

const relative = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

function editedAgo(iso?: string) {
  if (!iso) return '';
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (!Number.isFinite(minutes)) return '';
  if (minutes > -60) return relative.format(Math.min(minutes, 0), 'minute');
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), 'hour');
  return relative.format(Math.round(minutes / 1440), 'day');
}

export function HomeView() {
  const { documents, loading, openCommandMenu, createPage } = useWorkspace();
  const tools = useToolActions();
  const mod = useModKey();
  const [today, setToday] = useState<{ greeting: string; date: string } | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    setToday({
      greeting: hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening',
      date: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
    });
  }, []);

  // There is no open page here, so "insert into note" copies the text instead.
  useEffect(() => {
    const onInsert = async (e: Event) => {
      const markdown = (e as CustomEvent<{ markdown: string }>).detail?.markdown;
      if (!markdown) return;
      try {
        await navigator.clipboard.writeText(markdown);
        setNotice('No page is open, so the text was copied. Open a page and paste it.');
      } catch {
        setNotice('No page is open. Open a page, then insert again.');
      }
    };
    window.addEventListener('notion:insert_markdown', onInsert);
    return () => window.removeEventListener('notion:insert_markdown', onInsert);
  }, []);

  const recent = documents
    .filter((d) => !d.is_archived)
    .sort((a, b) => +new Date(b.updated_at || b.created_at) - +new Date(a.updated_at || a.created_at))
    .slice(0, 8);

  return (
    <div className="mx-auto w-full max-w-4xl px-5 md:px-10 pt-16 md:pt-20 pb-24">
      <h1 className="text-3xl font-bold tracking-tight min-h-9">
        {today ? `${today.greeting}, Laksha` : ''}
      </h1>
      <p className="mt-1 text-sm text-neutral-500 min-h-5">{today?.date}</p>

      <button
        type="button"
        onClick={openCommandMenu}
        className="mt-7 w-full flex items-center gap-3 h-14 px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-left text-neutral-500 hover:border-purple-500 transition-colors cursor-pointer"
      >
        <Search className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        <span className="flex-1 truncate">Search pages, tools and actions</span>
        <kbd className="hidden sm:block text-xs font-sans text-neutral-400">{mod}K</kbd>
      </button>

      {notice && (
        <p role="status" className="mt-4 text-sm px-4 py-3 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200">
          {notice}
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <section aria-labelledby="recent-heading" className="lg:order-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h2 id="recent-heading" className="text-base font-semibold">Recent pages</h2>
            <button
              type="button"
              onClick={createPage}
              className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-[13px] font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New page
            </button>
          </div>

          {loading ? (
            <div aria-label="Loading pages" className="space-y-2 pt-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 rounded-md bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="py-6 text-sm text-neutral-500">
              Nothing here yet. Select New page to write your first note.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-200/70 dark:divide-neutral-800">
              {recent.map((doc) => (
                <li key={doc.id}>
                  <Link
                    href={`/doc/${doc.id}`}
                    className="flex items-center gap-3 min-h-12 px-2 -mx-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors"
                  >
                    <span aria-hidden="true">{doc.icon || '📄'}</span>
                    <span className="flex-1 truncate text-sm font-medium">{doc.title || 'Untitled'}</span>
                    <span className="text-xs text-neutral-500 whitespace-nowrap">{editedAgo(doc.updated_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="tools-heading" className="lg:order-2">
          <h2 id="tools-heading" className="text-base font-semibold mb-2 h-8 flex items-center">Clinical tools</h2>
          <ul className="rounded-xl bg-neutral-100/80 dark:bg-neutral-800/50 p-1.5">
            {CLINICAL_TOOLS.map(({ key, label, hint, icon: Icon }) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={tools[key]}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-white dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  <Icon className="w-5 h-5 flex-shrink-0 text-purple-600 dark:text-purple-400" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">{label}</span>
                    <span className="block text-xs text-neutral-500">{hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
