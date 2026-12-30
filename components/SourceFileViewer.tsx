'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  X,
  ExternalLink,
  Download,
  Loader2,
  Lock,
  AlertCircle,
  Columns2,
  Maximize2,
  FileText,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

interface SourceFileMeta {
  signedUrl: string;
  downloadUrl: string;
  filePath: string;
  fileName: string;
  isPdf: boolean;
  expiresIn: number;
}

interface SourceFileViewerProps {
  docId: string;
  docTitle: string;
  sourceFilePath: string;
  mode: 'drawer' | 'split';
  onToggleMode: () => void;
  onClose: () => void;
}

export function SourceFileViewer({
  docId,
  docTitle,
  sourceFilePath,
  mode,
  onToggleMode,
  onClose,
}: SourceFileViewerProps) {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [fileMeta, setFileMeta] = useState<SourceFileMeta | null>(null);

  const isPdfPath = /\.pdf$/i.test(sourceFilePath);

  const fetchSignedUrl = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNeedsAuth(false);

    try {
      if (!supabase) {
        setNeedsAuth(true);
        setLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      const session: Session | null = data?.session || null;

      if (!session?.access_token) {
        setNeedsAuth(true);
        setLoading(false);
        return;
      }

      const res = await fetch(
        `/api/source-file?docId=${encodeURIComponent(docId)}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        }
      );

      const payload = await res.json().catch(() => null);
      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }
      if (!res.ok || !payload?.signedUrl) {
        throw new Error(payload?.error || `HTTP ${res.status}: Could not load private file.`);
      }

      setFileMeta(payload as SourceFileMeta);
    } catch (err: any) {
      setError(err?.message || 'Failed to retrieve signed URL.');
    } finally {
      setLoading(false);
    }
  }, [supabase, docId]);

  useEffect(() => {
    fetchSignedUrl();
  }, [fetchSignedUrl, sourceFilePath]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const panelContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#1C2421]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#E4EDE8] dark:border-[#2A3631] bg-[#F8FAF9] dark:bg-[#171E1B] flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
            {isPdfPath ? (
              <FileText className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <ImageIcon className="w-4 h-4" strokeWidth={1.75} />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-[13.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] truncate">
              Original {isPdfPath ? 'PDF' : 'Image'} · {docTitle}
            </h3>
            <p className="text-[11px] text-[#5C6B66] dark:text-[#8E9F98] inline-flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" strokeWidth={2} />
              Private signed link · expires in 1 hr
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={onToggleMode}
            title={mode === 'split' ? 'Expand drawer view' : 'Side-by-side split view'}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] transition cursor-pointer"
          >
            {mode === 'split' ? (
              <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Columns2 className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>

          {fileMeta && (
            <>
              <a
                href={fileMeta.downloadUrl}
                download={fileMeta.fileName}
                title="Download original file"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] transition"
              >
                <Download className="w-4 h-4" strokeWidth={1.75} />
              </a>
              <a
                href={fileMeta.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in new tab"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] transition"
              >
                <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
              </a>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close original viewer"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#FDF2F4] dark:hover:bg-[#3A252B] hover:text-[#7A3446] dark:hover:text-[#F4CFD9] transition cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-auto bg-[#F1F5F3] dark:bg-[#121715]">
        {loading ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center gap-2 text-sm text-[#5C6B66] dark:text-[#8E9F98]">
            <Loader2 className="w-5 h-5 animate-spin text-[#7FAF9B]" />
            <span>Generating private signed URL...</span>
          </div>
        ) : needsAuth ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center">
              <Lock className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="font-display text-[15px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                Sign in to view your private reference
              </p>
              <p className="text-[13px] text-[#5C6B66] dark:text-[#8E9F98]">
                Original Red Whale sheets are kept in a private authenticated bucket and never exposed publicly.
              </p>
            </div>
            <Link
              href="/guidelines"
              className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:text-[#E8EFEC] text-xs font-semibold transition"
            >
              Sign in via Trust Guidelines →
            </Link>
          </div>
        ) : error ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="w-6 h-6 text-[#C97B92]" strokeWidth={1.75} />
            <p className="text-[13.5px] text-[#7A3446] dark:text-[#F4CFD9] max-w-sm">{error}</p>
            <button
              type="button"
              onClick={fetchSignedUrl}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] hover:border-[#7FAF9B] transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        ) : fileMeta?.isPdf ? (
          <iframe
            src={fileMeta.signedUrl}
            title={`Original PDF for ${docTitle}`}
            className="w-full h-full min-h-[70vh] border-0 bg-white"
          />
        ) : fileMeta ? (
          <div className="p-3 sm:p-5 flex items-start justify-center min-h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fileMeta.signedUrl}
              alt={`Original Red Whale reference for ${docTitle}`}
              className="max-w-full h-auto rounded-xl border border-[#DCE7E2] dark:border-[#2A3631] shadow-sm bg-white"
            />
          </div>
        ) : null}
      </div>
    </div>
  );

  // Desktop side-by-side split view
  if (mode === 'split') {
    return (
      <aside
        aria-label="Original Red Whale reference viewer"
        className="print:hidden hidden lg:block sticky top-[116px] h-[calc(100vh-132px)] rounded-2xl border border-[#DCE7E2] dark:border-[#2A3631] shadow-[0_4px_20px_rgba(42,51,48,0.06)] overflow-hidden"
      >
        {panelContent}
      </aside>
    );
  }

  // Modal / Slide-over drawer (default on mobile & expandable on desktop)
  return (
    <div
      className="print:hidden fixed inset-0 z-50 flex justify-end bg-[#2A3330]/25 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Original reference for ${docTitle}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:w-[92vw] lg:w-[62vw] max-w-4xl h-full shadow-2xl border-l border-[#DCE7E2] dark:border-[#2A3631] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {panelContent}
      </div>
    </div>
  );
}
