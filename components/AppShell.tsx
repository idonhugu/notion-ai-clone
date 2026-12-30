'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Search,
  Wrench,
  GraduationCap,
  Sun,
  Moon,
  Cross,
  FolderOpen,
  Plus,
  ChevronDown,
  FileText,
  LogOut,
  Lock,
} from 'lucide-react';
import { Document } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import {
  fetchAllDocuments,
  createDocument,
  DEFAULT_STARTER_DOC,
  safeSetStorage,
  toLightDoc,
} from '@/lib/api/documents';
import { GP_HUB_ID, stripEmojis } from '@/lib/clinicalTaxonomy';
import { isHiddenCompanionDoc } from '@/lib/externalLinks';
import { useTheme } from './ThemeProvider';
import { ClinicalToolsProvider } from './ClinicalToolsContext';
import { SearchOverlay } from './SearchOverlay';

interface AppShellProps {
  children: React.ReactNode;
  activeDocId?: string;
  initialDoc?: Document;
  hideFooterNavOnPrint?: boolean;
  onDocumentsLoaded?: (docs: Document[]) => void;
}

export function AppShell({
  children,
  activeDocId,
  initialDoc,
  onDocumentsLoaded,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const notesRef = useRef<HTMLDivElement>(null);

  // Fetch documents + live Supabase Realtime sync
  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    async function loadDocs() {
      try {
        const data = await fetchAllDocuments();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setDocuments(data);
          onDocumentsLoaded?.(data);
        }
      } catch (err) {
        console.error('Failed to load documents:', err);
        if (isMounted) setDocuments([DEFAULT_STARTER_DOC]);
      }
    }

    loadDocs();

    const channel = supabase
      ? supabase
          .channel('realtime_documents_shell')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'documents' },
            (payload: any) => {
              if (!isMounted) return;
              if (payload.eventType === 'INSERT' && payload.new) {
                const newDoc = payload.new as Document;
                setDocuments((prev) =>
                  prev.some((d) => d.id === newDoc.id) ? prev : [newDoc, ...prev]
                );
              } else if (payload.eventType === 'UPDATE' && payload.new) {
                const updated = payload.new as Document;
                setDocuments((prev) =>
                  prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d))
                );
              } else if (payload.eventType === 'DELETE' && payload.old) {
                setDocuments((prev) => prev.filter((d) => d.id !== payload.old.id));
              }
            }
          )
          .subscribe()
      : null;

    const handleDocCreated = (e: Event) => {
      const { detail } = e as CustomEvent<Document>;
      if (detail?.id) {
        setDocuments((prev) =>
          prev.some((d) => d.id === detail.id) ? prev : [detail, ...prev]
        );
      }
    };
    const handleDocUpdated = (e: Event) => {
      const { detail } = e as CustomEvent<Partial<Document> & { id: string }>;
      if (detail?.id) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === detail.id ? { ...d, ...detail } : d))
        );
      }
    };
    const handleDocDeleted = (e: Event) => {
      const { detail } = e as CustomEvent<{ id: string; permanent?: boolean }>;
      if (detail?.id) {
        setDocuments((prev) =>
          detail.permanent
            ? prev.filter((d) => d.id !== detail.id)
            : prev.map((d) => (d.id === detail.id ? { ...d, is_archived: true } : d))
        );
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadDocs();
    };

    window.addEventListener('notion:doc_created', handleDocCreated);
    window.addEventListener('notion:doc_updated', handleDocUpdated);
    window.addEventListener('notion:doc_deleted', handleDocDeleted);
    window.addEventListener('notion:sync_requested', loadDocs);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isMounted = false;
      window.removeEventListener('notion:doc_created', handleDocCreated);
      window.removeEventListener('notion:doc_updated', handleDocUpdated);
      window.removeEventListener('notion:doc_deleted', handleDocDeleted);
      window.removeEventListener('notion:sync_requested', loadDocs);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  // Cmd/Ctrl+K global search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((v) => !v);
      }
    };
    const openSearchEvt = () => setIsSearchOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('gp:open_search', openSearchEvt);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('gp:open_search', openSearchEvt);
    };
  }, []);

  // Close Notes dropdown when clicking outside
  useEffect(() => {
    if (!isNotesOpen) return;
    const onClick = (e: MouseEvent) => {
      if (notesRef.current && !notesRef.current.contains(e.target as Node)) {
        setIsNotesOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [isNotesOpen]);

  const companionNotes = documents.filter(
    (d) =>
      !d.is_archived &&
      !d.parent_id &&
      d.id !== GP_HUB_ID &&
      !isHiddenCompanionDoc(d.title)
  );

  const handleNewNote = async () => {
    setIsCreating(true);
    try {
      const created = await createDocument({
        title: 'Untitled Note',
        parent_id: null,
        icon: '',
      });
      if (created?.id) {
        setDocuments((prev) => {
          const next = [created, ...prev];
          safeSetStorage('notion_ai_docs', JSON.stringify(next.map(toLightDoc)));
          return next;
        });
        setIsNotesOpen(false);
        router.push(`/doc/${created.id}`);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleSignOut = () => {
    document.cookie = 'notion_admin_session=; path=/; max-age=0';
    router.push('/login');
  };

  const isHome = pathname === '/';
  const isTools = pathname === '/tools';
  const isGuidelines = pathname === '/guidelines';
  const isAkt = pathname === '/akt';

  return (
    <ClinicalToolsProvider
      initialDocContext={{
        id: initialDoc?.id || activeDocId,
        title: initialDoc?.title ? stripEmojis(initialDoc.title) : "Laksha's GP Workplace",
      }}
    >
      <div className="min-h-screen flex flex-col bg-[#F8FAF9] dark:bg-[#141A18] text-[#2A3330] dark:text-[#E8EFEC] transition-colors">
        {/* Minimal Slim Top Header Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 h-14 bg-[#FFFFFF]/90 dark:bg-[#18201D]/90 backdrop-blur-md border-b border-[#DCE7E2] dark:border-[#2C3833] print:hidden">
          <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
            {/* Brand */}
            <Link
              href="/"
              className="flex items-center gap-2.5 min-h-[44px] pr-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7FAF9B]"
            >
              <span className="w-8 h-8 rounded-lg bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C8DED5] dark:border-[#355246] text-[#2A3330] dark:text-[#A8D4C2] flex items-center justify-center shadow-xs flex-shrink-0">
                <Cross className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="font-display font-semibold tracking-tight text-[15.5px] text-[#2A3330] dark:text-[#E8EFEC] whitespace-nowrap">
                Laksha&apos;s{' '}
                <span className="text-[#3D6A58] dark:text-[#98C7B4] font-medium">
                  GP Workplace
                </span>
              </span>
            </Link>

            {/* Desktop Navigation Links (No wide Notion sidebar) */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-[13.5px] font-medium transition ${
                  isHome
                    ? 'bg-[#E6F3EE] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                    : 'text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <Home className="w-4 h-4" />
                Home
              </Link>
              <Link
                href="/tools"
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-[13.5px] font-medium transition ${
                  isTools
                    ? 'bg-[#E6F3EE] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                    : 'text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <Wrench className="w-4 h-4" />
                Tools
              </Link>
              <Link
                href="/guidelines"
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-[13.5px] font-medium transition ${
                  isGuidelines
                    ? 'bg-[#E6F3EE] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                    : 'text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Trust Guidelines
              </Link>
              <Link
                href="/akt"
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-[13.5px] font-medium transition ${
                  isAkt
                    ? 'bg-[#E6F3EE] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                    : 'text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                AKT Revision
              </Link>
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5">
              {/* Compact Search Trigger */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 min-h-[38px] rounded-lg border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-[#424D49] dark:text-[#A3B3AC] hover:border-[#7FAF9B] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] text-[13px] transition"
                aria-label="Open search"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Search</span>
                <kbd className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] text-[#424D49] dark:text-[#A3B3AC]">
                  ⌘K
                </kbd>
              </button>

              {/* Notes & Files Dropdown (One Day Essentials, Admin, Pearls, etc.) */}
              <div className="relative" ref={notesRef}>
                <button
                  onClick={() => setIsNotesOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-lg text-[13.5px] font-medium text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition"
                  aria-label="Notes and files"
                  aria-expanded={isNotesOpen}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Notes</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {isNotesOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-[#1C2421] rounded-xl shadow-xl border border-[#DCE7E2] dark:border-[#2C3833] py-1.5 z-50">
                    <div className="px-3 py-1.5 flex items-center justify-between border-b border-[#E9F0ED] dark:border-[#26312D] mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#424D49] dark:text-[#A3B3AC]">
                        My Notes &amp; Files
                      </span>
                      <button
                        onClick={handleNewNote}
                        disabled={isCreating}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#3D6A58] dark:text-[#98C7B4] hover:underline disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        New
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto px-1">
                      {companionNotes.map((doc) => (
                        <Link
                          key={doc.id}
                          href={`/doc/${doc.id}`}
                          onClick={() => setIsNotesOpen(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 min-h-[40px] rounded-lg text-[13.5px] text-[#2A3330] dark:text-[#E8EFEC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition"
                        >
                          <FileText className="w-4 h-4 text-[#7FAF9B] flex-shrink-0" />
                          <span className="truncate">{stripEmojis(doc.title) || 'Untitled'}</span>
                        </Link>
                      ))}
                      {companionNotes.length === 0 && (
                        <div className="px-3 py-2 text-xs text-[#424D49] dark:text-[#A3B3AC]">
                          No companion notes yet
                        </div>
                      )}
                    </div>
                    <div className="border-t border-[#E9F0ED] dark:border-[#26312D] mt-1 pt-1 px-1">
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-[#424D49] dark:text-[#A3B3AC] hover:text-[#8F4358] hover:bg-[#F8E1E7]/60 dark:hover:bg-[#3A252B] transition"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dark Mode Toggle */}
              <button
                onClick={toggleTheme}
                className="inline-flex items-center justify-center w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode (late-night AKT)'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px] text-[#E5CA7E]" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 w-full pb-20 md:pb-8">{children}</main>

        {/* Mobile Sticky Bottom Navigation Bar (4 Tabs: Home | Search | Tools | AKT) */}
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF]/95 dark:bg-[#18201D]/95 backdrop-blur-md border-t border-[#DCE7E2] dark:border-[#2C3833] pb-safe print:hidden"
          aria-label="Primary mobile navigation"
        >
          <div className="grid grid-cols-4 h-16">
            <Link
              href="/"
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition ${
                isHome
                  ? 'text-[#3D6A58] dark:text-[#98C7B4]'
                  : 'text-[#5C6B66] dark:text-[#8E9F98]'
              }`}
            >
              <Home className={`w-5 h-5 ${isHome ? 'stroke-[2.25]' : ''}`} />
              <span>Home</span>
            </Link>

            <button
              onClick={() => setIsSearchOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition ${
                isSearchOpen
                  ? 'text-[#3D6A58] dark:text-[#98C7B4]'
                  : 'text-[#5C6B66] dark:text-[#8E9F98]'
              }`}
            >
              <Search className="w-5 h-5" />
              <span>Search</span>
            </button>

            <Link
              href="/tools"
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition ${
                isTools
                  ? 'text-[#3D6A58] dark:text-[#98C7B4]'
                  : 'text-[#5C6B66] dark:text-[#8E9F98]'
              }`}
            >
              <Wrench className={`w-5 h-5 ${isTools ? 'stroke-[2.25]' : ''}`} />
              <span>Tools</span>
            </Link>

            <Link
              href="/akt"
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition ${
                isAkt
                  ? 'text-[#3D6A58] dark:text-[#98C7B4]'
                  : 'text-[#5C6B66] dark:text-[#8E9F98]'
              }`}
            >
              <GraduationCap className={`w-5 h-5 ${isAkt ? 'stroke-[2.25]' : ''}`} />
              <span>AKT</span>
            </Link>
          </div>
        </nav>

        {/* Global Instant Search Overlay */}
        <SearchOverlay
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          documents={documents}
        />
      </div>
    </ClinicalToolsProvider>
  );
}
