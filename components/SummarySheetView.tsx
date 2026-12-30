'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  Loader2,
  Printer,
  RefreshCw,
  AlertCircle,
  Sparkles,
  FileUp,
  Wand2,
  FileText,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import {
  SummarySheetData,
  SUMMARY_SHEET_MAX_BYTES,
} from '@/lib/summarySheet';
import { createClient } from '@/lib/supabase/client';
import { SummarySheet } from './SummarySheet';

const VERCEL_SAFE_UPLOAD_BYTES = 4 * 1024 * 1024;

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function compressImageForUpload(file: File): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image in browser.'));
      el.src = bitmapUrl;
    });

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 1320, quality: 0.8 },
      { maxDim: 1120, quality: 0.72 },
      { maxDim: 960, quality: 0.65 },
    ];

    let lastBlob: Blob | null = null;
    for (const cfg of attempts) {
      const scale = Math.min(1, cfg.maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', cfg.quality)
      );
      if (blob) {
        lastBlob = blob;
        if (blob.size <= VERCEL_SAFE_UPLOAD_BYTES) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'red-whale-sheet';
          return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
        }
      }
    }

    if (lastBlob) {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'red-whale-sheet';
      return new File([lastBlob], `${baseName}.jpg`, { type: 'image/jpeg' });
    }
    return file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface SummarySheetViewProps {
  presentationId: string;
  presentationTitle: string;
  sheet: SummarySheetData | null;
  sourceFilePath?: string | null;
  loading?: boolean;
  onSheetGenerated: (
    sheet: SummarySheetData,
    sourceFilePath?: string | null,
    updatedContent?: any[] | null
  ) => void;
  onOpenOriginal?: () => void;
}

export function SummarySheetView({
  presentationId,
  presentationTitle,
  sheet,
  sourceFilePath = null,
  loading = false,
  onSheetGenerated,
  onOpenOriginal,
}: SummarySheetViewProps) {
  const [uploading, setUploading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mergedSuccess, setMergedSuccess] = useState(false);
  const [migrationHint, setMigrationHint] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const runGenerate = async (file?: File | null) => {
    setError(null);
    setNotice(null);
    setMergedSuccess(false);
    setMigrationHint(false);
    setUploading(true);
    let prepared: File | null = file || null;

    try {
      const fd = new FormData();
      fd.append('presentationId', presentationId);

      if (file) {
        const lower = file.name.toLowerCase();
        const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
        const isImage =
          file.type === 'image/png' ||
          file.type === 'image/jpeg' ||
          file.type === 'image/jpg' ||
          file.type === 'image/webp' ||
          /\.(png|jpe?g|webp)$/.test(lower);

        if (!isPdf && !isImage) {
          throw new Error('Please drop a PNG, JPG, WEBP image, or PDF of a Red Whale GEMS sheet.');
        }
        if (file.size > SUMMARY_SHEET_MAX_BYTES) {
          throw new Error(`File is ${formatMb(file.size)} (exceeds 20 MB maximum).`);
        }

        if (isImage) {
          setStatusText('Optimising screenshot for fast upload...');
          prepared = await compressImageForUpload(file);
        }

        if (prepared && prepared.size > VERCEL_SAFE_UPLOAD_BYTES) {
          throw new Error(
            isPdf
              ? `PDF is ${formatMb(prepared.size)}, which exceeds Vercel's ~4.5 MB limit. Try a screenshot of the key page(s).`
              : `Image is still ${formatMb(prepared.size)} after compression.`
          );
        }

        setStatusText(`Merging ${prepared ? formatMb(prepared.size) : ''} sheet into Summary Sheet & Full Notes...`);
        if (prepared) fd.append('file', prepared);
      } else {
        setStatusText(`Building visual Summary Sheet from your notes...`);
      }

      const headers: Record<string, string> = {};
      if (file) {
        const supabase = createClient();
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          const token = data?.session?.access_token;
          if (token) headers.Authorization = `Bearer ${token}`;
        }
      }

      const res = await fetch('/api/generate-summary-sheet', {
        method: 'POST',
        headers,
        body: fd,
      });

      const rawBody = await res.text();
      let payload: any = null;
      try {
        payload = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        payload = null;
      }

      if (payload?.source_file_notice) {
        setNotice(String(payload.source_file_notice));
      }

      if (payload?.notes_merged) {
        setMergedSuccess(true);
      }

      if (payload?.summary_sheet) {
        onSheetGenerated(
          payload.summary_sheet as SummarySheetData,
          payload.source_file_path ?? undefined,
          Array.isArray(payload.updated_content) ? payload.updated_content : null
        );
      }

      if (!res.ok) {
        if (payload?.migrationRequired) setMigrationHint(true);
        const serverMsg =
          payload?.error ||
          (rawBody && !rawBody.trim().startsWith('<')
            ? rawBody.trim().slice(0, 220)
            : res.status === 413
            ? 'Upload rejected (413 Payload Too Large).'
            : res.status === 504
            ? 'Server timed out waiting for Claude Sonnet 5.5 (504).'
            : res.statusText || 'Unexpected server error.');
        throw new Error(`HTTP ${res.status}: ${serverMsg}`);
      }

      if (!payload?.summary_sheet) {
        throw new Error(`HTTP ${res.status}: Server returned empty Summary Sheet payload.`);
      }
    } catch (err: any) {
      console.error('Summary sheet generation failed:', err);
      const rawMsg = err?.message || String(err);
      if (rawMsg === 'Failed to fetch' || err?.name === 'TypeError') {
        setError(
          `Network / upload error (${rawMsg})${
            prepared ? ` while sending ${formatMb(prepared.size)}` : ''
          }. Likely a body size limit, timeout, or connection drop.`
        );
      } else {
        setError(rawMsg);
      }
    } finally {
      setUploading(false);
      setStatusText('');
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const hiddenInput = (
    <input
      ref={fileRef}
      type="file"
      accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) runGenerate(f);
      }}
    />
  );

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] p-12 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#7FAF9B]" />
      </div>
    );
  }

  // Empty state: upload Red Whale sheet OR generate directly from existing notes
  if (!sheet) {
    return (
      <div className="space-y-4">
        {hiddenInput}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) runGenerate(f);
          }}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-11 text-center transition-all duration-150 ${
            isDragging
              ? 'border-[#7FAF9B] bg-[#E6F3EE]/80 dark:bg-[#22332C]'
              : 'border-[#C4DDD3] dark:border-[#355246] bg-white/85 dark:bg-[#1C2421]/90 shadow-[0_2px_12px_rgba(42,51,48,0.04)]'
          }`}
        >
          {uploading ? (
            <div className="space-y-3 py-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-[16px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  {statusText || 'Designing visual Summary Sheet...'}
                </p>
                <p className="text-[13px] text-[#5C6B66] dark:text-[#8E9F98]">
                  Picking the best pastel panels for {presentationTitle} via Claude Sonnet 5.5
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                <FileUp className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-[18px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  Build a 1-Page Visual Summary Sheet
                </h2>
                <p className="text-[14px] text-[#424D49] dark:text-[#A3B3AC] max-w-lg mx-auto">
                  Drop a Red Whale GEMS screenshot/PDF to merge with your notes — or generate a
                  dynamic pastel summary straight from your existing notes in one click.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => runGenerate(null)}
                  className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-sm font-semibold transition cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                  Generate from My Notes
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] hover:border-[#7FAF9B] text-[#2A3330] dark:text-[#E8EFEC] text-sm font-medium transition cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                  + Add Red Whale Sheet
                </button>
              </div>

              <p className="text-[11.5px] text-[#6E7D77] dark:text-[#7D9189] inline-flex items-center justify-center gap-1">
                <Lock className="w-3 h-3" strokeWidth={1.75} />
                Signed-in uploads are saved privately in your personal bucket (short-lived signed URLs only).
              </p>
            </div>
          )}
        </div>

        {mergedSuccess && (
        <div className="print:hidden flex items-center gap-2 p-3 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-xs font-medium text-[#2B5446] dark:text-[#CBE6DA]">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
          <span>Summary Sheet built and Full Notes updated with the new Red Whale pearls, doses, and cut-offs.</span>
        </div>
      )}

      {notice && (
        <div className="print:hidden flex items-start gap-2 p-3 rounded-xl bg-[#FDF3D7]/70 dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] text-xs text-[#6E561C] dark:text-[#F5E5B8]">
          <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-[13px] text-[#7A3446] dark:text-[#F4CFD9]">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="space-y-1">
              <p>{error}</p>
              {migrationHint && (
                <p className="text-[12px] opacity-90">
                  Run <code className="px-1 py-0.5 rounded bg-white/70 dark:bg-black/30 font-mono">supabase/migrations/20261230_summary_sheets.sql</code> in Supabase SQL Editor.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {hiddenInput}

      {/* Top Controls Bar */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[12px] text-[#5C6B66] dark:text-[#8E9F98]">
          <Sparkles className="w-3.5 h-3.5 text-[#7FAF9B]" strokeWidth={1.75} />
          <span>Dynamic pastel summary · 1-page printable</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sourceFilePath && onOpenOriginal && (
            <button
              type="button"
              onClick={onOpenOriginal}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
              {/\.pdf$/i.test(sourceFilePath) ? 'View Original PDF' : 'View Original'}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            Print / PDF
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => runGenerate(null)}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] transition disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7FAF9B]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            )}
            {uploading ? statusText || 'Updating...' : 'Refresh from Notes'}
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            Update with Sheet
          </button>
        </div>
      </div>

      {mergedSuccess && (
        <div className="print:hidden flex items-center gap-2 p-3 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-xs font-medium text-[#2B5446] dark:text-[#CBE6DA]">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
          <span>Summary Sheet built and Full Notes updated with the new Red Whale pearls, doses, and cut-offs.</span>
        </div>
      )}

      {notice && (
        <div className="print:hidden flex items-start gap-2 p-3 rounded-xl bg-[#FDF3D7]/70 dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] text-xs text-[#6E561C] dark:text-[#F5E5B8]">
          <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-xs text-[#7A3446] dark:text-[#F4CFD9]">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Dynamic Multi-Panel Summary Sheet */}
      <SummarySheet data={sheet} />
    </div>
  );
}
