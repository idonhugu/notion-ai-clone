'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  Loader2,
  Printer,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  Stethoscope,
  Pill,
  Users,
  BookMarked,
  ClipboardList,
  ArrowDown,
  AlertCircle,
  Sparkles,
  FileUp,
} from 'lucide-react';
import {
  SummarySheetData,
  SUMMARY_SHEET_MAX_BYTES,
} from '@/lib/summarySheet';

const CITATION_REGEX =
  /(\[(?:NICE\s+[A-Z0-9–-]+|BNF(?:\s+for\s+Children)?|BAD|PCDS|RCOG|FSRH|UKHSA|SIGN|BTS(?:\/NICE\/SIGN)?|BSG|BASHH|BSR|ESC|RCGP|MHRA|Red\s+Whale(?:\s+GEMS)?|Personal\s*\/\s*Conference\s*Note|Conference\s*Pearl|[^[\]]{2,32}(?:\s+Conference|\s+Guidelines?))\])/g;

function pillClass(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('red whale')) {
    return 'bg-[#F8E1E7]/75 text-[#7A3446] border-[#EAC6D0] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]';
  }
  if (s.includes('personal') || s.includes('conference')) {
    return 'bg-[#EDE8F8] text-[#4E3F73] border-[#D8CEEE] dark:bg-[#2C263B] dark:text-[#DFD7F5] dark:border-[#463C5E]';
  }
  if (s.includes('ng12')) {
    return 'bg-[#FDF2F4] text-[#7A3446] border-[#F0D6DC] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]';
  }
  if (s.includes('bnf')) {
    return 'bg-[#E3F2EC] text-[#2B5446] border-[#CBE4DA] dark:bg-[#22332C] dark:text-[#98C7B4] dark:border-[#355246]';
  }
  return 'bg-[#F1F6F3] text-[#424D49] border-[#DCE7E2] dark:bg-[#222C28] dark:text-[#A3B3AC] dark:border-[#2F3D37]';
}

function CitedText({ text }: { text: string }) {
  if (!text || !text.includes('[')) return <>{text}</>;
  const parts = text.split(CITATION_REGEX);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 1 && part.startsWith('[') && part.endsWith(']')) {
          const label = part.slice(1, -1).trim();
          return (
            <span
              key={i}
              className={`inline-flex items-center px-1.5 py-0.2 rounded-full border text-[10.5px] font-medium leading-[1.45] whitespace-nowrap align-middle ml-1 ${pillClass(
                label
              )}`}
            >
              {label}
            </span>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

const STEP_TONES = {
  sage: {
    card: 'bg-[#E6F3EE]/60 dark:bg-[#22332C]/80 border-[#C4DDD3] dark:border-[#355246]',
    badge: 'bg-[#7FAF9B]/25 text-[#2B5446] dark:bg-[#2E473D] dark:text-[#CBE6DA] border-[#7FAF9B]/50',
    outcome: 'bg-white/90 text-[#2B5446] border-[#C4DDD3] dark:bg-[#1C2421] dark:text-[#98C7B4] dark:border-[#355246]',
  },
  blue: {
    card: 'bg-[#F0F7FC] dark:bg-[#1C2A35] border-[#D4E6F3] dark:border-[#2E4454]',
    badge: 'bg-[#E0F0FA] text-[#2B5472] dark:bg-[#243948] dark:text-[#CFE6F7] border-[#9CC8E6]/60',
    outcome: 'bg-white/90 text-[#2B5472] border-[#CBE3F2] dark:bg-[#1C2421] dark:text-[#9FCBE8] dark:border-[#2E4454]',
  },
  butter: {
    card: 'bg-[#FDF3D7]/65 dark:bg-[#362F1E]/75 border-[#EBDBAD] dark:border-[#52462B]',
    badge: 'bg-[#FDF3D7] text-[#6E561C] dark:bg-[#463C25] dark:text-[#F5E5B8] border-[#D6B869]/60',
    outcome: 'bg-white/90 text-[#6E561C] border-[#EBDBAD] dark:bg-[#1C2421] dark:text-[#E8CE82] dark:border-[#52462B]',
  },
  blush: {
    card: 'bg-[#FDF2F4] dark:bg-[#2E1E22] border-[#F0D6DC] dark:border-[#4B2F37]',
    badge: 'bg-[#F8E1E7] text-[#7A3446] dark:bg-[#4B2F37] dark:text-[#F4CFD9] border-[#C97B92]/50',
    outcome: 'bg-white/90 text-[#7A3446] border-[#F0D6DC] dark:bg-[#1C2421] dark:text-[#E8A5B8] dark:border-[#4B2F37]',
  },
  lavender: {
    card: 'bg-[#EDE8F8]/70 dark:bg-[#2C263B]/80 border-[#D8CEEE] dark:border-[#463C5E]',
    badge: 'bg-[#EDE8F8] text-[#4E3F73] dark:bg-[#39304E] dark:text-[#DFD7F5] border-[#A695CE]/60',
    outcome: 'bg-white/90 text-[#4E3F73] border-[#D8CEEE] dark:bg-[#1C2421] dark:text-[#C1B3E8] dark:border-[#463C5E]',
  },
};

interface SummarySheetViewProps {
  presentationId: string;
  presentationTitle: string;
  sheet: SummarySheetData | null;
  loading?: boolean;
  onSheetGenerated: (sheet: SummarySheetData) => void;
}

const VERCEL_SAFE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB safety margin under Vercel's 4.5 MB limit

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resize/compress uploaded screenshots client-side (max 1600px, JPEG quality ~0.80)
 * so Retina PNGs stay crisp for flowchart text while fitting comfortably under Vercel's 4.5 MB limit.
 */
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
      { maxDim: 1600, quality: 0.8 },
      { maxDim: 1280, quality: 0.72 },
      { maxDim: 1024, quality: 0.65 },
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

      // White backdrop prevents transparent PNG areas from turning black in JPEG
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
  } catch (err) {
    console.warn('Client image compression skipped, falling back to original file:', err);
    return file;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function SummarySheetView({
  presentationId,
  presentationTitle,
  sheet,
  loading = false,
  onSheetGenerated,
}: SummarySheetViewProps) {
  const [uploading, setUploading] = useState(false);
  const [statusText, setStatusText] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [migrationHint, setMigrationHint] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setMigrationHint(false);

    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isImage =
      file.type === 'image/png' ||
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      file.type === 'image/webp' ||
      /\.(png|jpe?g|webp)$/.test(lower);

    if (!isPdf && !isImage) {
      setError('Please drop a PNG, JPG, WEBP image, or PDF of a Red Whale GEMS sheet.');
      return;
    }
    if (file.size > SUMMARY_SHEET_MAX_BYTES) {
      setError(`File is ${formatMb(file.size)} (exceeds the 20 MB maximum).`);
      return;
    }

    setUploading(true);
    let prepared = file;
    try {
      if (isImage) {
        setStatusText('Optimising screenshot for fast upload...');
        prepared = await compressImageForUpload(file);
      }

      if (prepared.size > VERCEL_SAFE_UPLOAD_BYTES) {
        throw new Error(
          isPdf
            ? `PDF is ${formatMb(prepared.size)}, which exceeds Vercel's ~4.5 MB upload limit. Try saving a screenshot of the key page(s) or compressing the PDF first.`
            : `Image is still ${formatMb(prepared.size)} after compression (exceeds ~4 MB limit). Please try cropping or lowering resolution.`
        );
      }

      setStatusText(
        `Sending ${formatMb(prepared.size)} to Claude Sonnet 5.5...`
      );

      const fd = new FormData();
      fd.append('presentationId', presentationId);
      fd.append('file', prepared);

      const res = await fetch('/api/generate-summary-sheet', {
        method: 'POST',
        body: fd,
      });

      const rawBody = await res.text();
      let payload: any = null;
      try {
        payload = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        payload = null;
      }

      if (payload?.summary_sheet) {
        onSheetGenerated(payload.summary_sheet as SummarySheetData);
      }

      if (!res.ok) {
        if (payload?.migrationRequired) setMigrationHint(true);
        const serverMsg =
          payload?.error ||
          (rawBody && !rawBody.trim().startsWith('<')
            ? rawBody.trim().slice(0, 220)
            : res.status === 413
            ? 'Upload rejected by server (413 Payload Too Large).'
            : res.status === 504
            ? 'Server timed out waiting for Claude Sonnet 5.5 (504 Gateway Timeout). Try a smaller or cropped image.'
            : res.statusText || 'Unexpected server error.');
        throw new Error(`HTTP ${res.status}: ${serverMsg}`);
      }

      if (!payload?.summary_sheet) {
        throw new Error(`HTTP ${res.status}: Server returned empty summary sheet payload.`);
      }
    } catch (err: any) {
      console.error('Summary sheet upload failed:', err);
      const rawMsg = err?.message || String(err);
      if (rawMsg === 'Failed to fetch' || err?.name === 'TypeError') {
        setError(
          `Network / upload error (${rawMsg}) while sending ${formatMb(
            prepared.size
          )} (${prepared.type || 'file'}). This usually happens if the file exceeded Vercel's 4.5 MB limit, the request timed out, or the connection dropped.`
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
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  );

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] p-12 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#7FAF9B]" />
      </div>
    );
  }

  // Empty state: one-click Red Whale GEMS dropzone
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
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => !uploading && fileRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-150 cursor-pointer ${
            isDragging
              ? 'border-[#7FAF9B] bg-[#E6F3EE]/80 dark:bg-[#22332C]'
              : 'border-[#C4DDD3] dark:border-[#355246] bg-white/85 dark:bg-[#1C2421]/90 hover:border-[#7FAF9B] hover:bg-[#E6F3EE]/35 dark:hover:bg-[#22332C]/60 shadow-[0_2px_12px_rgba(42,51,48,0.04)]'
          }`}
        >
          {uploading ? (
            <div className="space-y-3 py-2">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-[16px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  {statusText || 'Building Summary Sheet with Claude Sonnet 5.5...'}
                </p>
                <p className="text-[13px] text-[#5C6B66] dark:text-[#8E9F98]">
                  Extracting the flowchart &amp; merging cleanly with your notes for {presentationTitle}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                <FileUp className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-[17px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  + Add Red Whale Sheet
                </h2>
                <p className="text-[14px] text-[#424D49] dark:text-[#A3B3AC] max-w-md mx-auto">
                  Drop a screenshot (PNG, JPG, WEBP) or PDF of a Red Whale GEMS sheet to merge it
                  with your existing notes into a single-page pastel Summary Sheet.
                </p>
              </div>
              <div className="pt-1 flex items-center justify-center">
                <span className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-sm font-semibold transition">
                  <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                  Choose Image or PDF
                </span>
              </div>
              <p className="text-[11.5px] text-[#6E7D77] dark:text-[#7D9189] pt-1">
                Processed strictly in memory &middot; the uploaded file is discarded after extraction and never stored or shared.
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-[13px] text-[#7A3446] dark:text-[#F4CFD9]">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="space-y-1">
              <p>{error}</p>
              {migrationHint && (
                <p className="text-[12px] opacity-90">
                  Run <code className="px-1 py-0.5 rounded bg-white/70 dark:bg-black/30 font-mono">supabase/migrations/20261230_summary_sheets.sql</code> in Supabase Dashboard &rarr; SQL Editor to save sheets persistently.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {hiddenInput}

      {/* Top Action Strip: Guideline Tag + Print + Regenerate */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[12px] font-semibold text-[#2B5446] dark:text-[#CBE6DA]">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>{sheet.guideline_tag}</span>
        </div>

        <div className="print:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] hover:border-[#7FAF9B] text-xs font-medium text-[#2A3330] dark:text-[#E8EFEC] transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={() => !uploading && fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                Regenerate / Update
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-xs text-[#7A3446] dark:text-[#F4CFD9]">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Assessment Cards Grid */}
      {sheet.assessment_cards.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sheet.assessment_cards.map((card, i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-4 space-y-2"
            >
              <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
                <ClipboardList className="w-3.5 h-3.5" strokeWidth={1.75} />
                {card.label}
              </h3>
              <ul className="space-y-1.5 text-[14px] text-[#2A3330] dark:text-[#E8EFEC] leading-relaxed">
                {card.points.map((pt, j) => (
                  <li key={j} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7FAF9B] mt-2 flex-shrink-0" />
                    <span>
                      <CitedText text={pt} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Examine For Strip */}
      {sheet.examine_for.length > 0 && (
        <section className="bg-[#F0F7FC] dark:bg-[#1C2A35] border border-[#D4E6F3] dark:border-[#2E4454] border-l-[3px] border-l-[#6EA4C9] rounded-2xl p-4 space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#2B5472] dark:text-[#9FCBE8]">
            <Stethoscope className="w-3.5 h-3.5" strokeWidth={1.75} />
            Examine For
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {sheet.examine_for.map((item, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-lg bg-white/85 dark:bg-[#141A18]/50 border border-[#D4E6F3] dark:border-[#2E4454] text-[13px] text-[#2A3330] dark:text-[#E2EFF8]"
              >
                <CitedText text={item} />
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Stepwise Decision Flowchart */}
      {sheet.flowchart_steps.length > 0 && (
        <section className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-[15px] font-bold text-[#2A3330] dark:text-[#E8EFEC]">
            Decision Pathway &amp; Management
          </h2>
          <div className="space-y-1">
            {sheet.flowchart_steps.map((node, idx) => {
              const t = STEP_TONES[node.tone || 'sage'] || STEP_TONES.sage;
              const isLast = idx === sheet.flowchart_steps.length - 1;
              return (
                <div key={node.step}>
                  <div className={`rounded-xl border p-3.5 sm:p-4 space-y-2 ${t.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full border text-[11.5px] font-bold ${t.badge}`}
                        >
                          {node.step}
                        </span>
                        <span className="font-display text-[14px] font-bold text-[#2A3330] dark:text-[#E8EFEC]">
                          {node.condition}
                        </span>
                        {node.threshold && (
                          <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#141A18]/60 border border-[#DCE7E2] dark:border-[#2C3833] text-[11.5px] font-semibold text-[#2A3330] dark:text-[#CFE0D9]">
                            {node.threshold}
                          </span>
                        )}
                      </div>
                      {node.outcome && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${t.outcome}`}
                        >
                          {node.outcome}
                        </span>
                      )}
                    </div>

                    <p className="text-[14px] text-[#2A3330] dark:text-[#E8EFEC] leading-relaxed pl-8">
                      <CitedText text={node.action} />
                    </p>

                    {node.doses && node.doses.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-8">
                        {node.doses.map((d, di) => (
                          <span
                            key={di}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#141A18]/70 border border-[#C4DDD3] dark:border-[#355246] text-[11.5px] font-semibold text-[#2B5446] dark:text-[#98C7B4]"
                          >
                            <Pill className="w-3 h-3" strokeWidth={1.75} />
                            {d}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isLast && (
                    <div className="flex justify-center py-0.5 text-[#7FAF9B]">
                      <ArrowDown className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Special Groups (Buttercream) */}
      {sheet.special_groups.length > 0 && (
        <section className="bg-[#FDF3D7] dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] border-l-[3px] border-l-[#C7A54F] rounded-2xl p-4 space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#6E561C] dark:text-[#F5E5B8]">
            <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
            Special Groups &amp; Cautions
          </h3>
          <ul className="space-y-1.5 text-[14px] text-[#3F3212] dark:text-[#F5E9C6] leading-relaxed">
            {sheet.special_groups.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C7A54F] mt-2 flex-shrink-0" />
                <span>
                  <CitedText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Red Flags (Blush) */}
      {sheet.red_flags.length > 0 && (
        <section className="bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] border-l-[3px] border-l-[#C97B92] rounded-2xl p-4 space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#7A3446] dark:text-[#F4CFD9]">
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
            Red Flags &amp; 2WW Criteria
          </h3>
          <ul className="space-y-1.5 text-[14px] text-[#4F2530] dark:text-[#F3DCE2] leading-relaxed">
            {sheet.red_flags.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C97B92] mt-2 flex-shrink-0" />
                <span>
                  <CitedText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Safety-Netting & Pearls (Baby Blue) */}
      {sheet.safety_netting_and_pearls.length > 0 && (
        <section className="bg-[#F0F7FC] dark:bg-[#1C2A35] border border-[#D4E6F3] dark:border-[#2E4454] border-l-[3px] border-l-[#6EA4C9] rounded-2xl p-4 space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#2B5472] dark:text-[#9FCBE8]">
            <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.75} />
            Safety-Netting &amp; Clinical Pearls
          </h3>
          <ul className="space-y-1.5 text-[14px] text-[#2A3330] dark:text-[#E2EFF8] leading-relaxed">
            {sheet.safety_netting_and_pearls.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6EA4C9] mt-2 flex-shrink-0" />
                <span>
                  <CitedText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Quiet Compact Sources Footer */}
      {sheet.sources.length > 0 && (
        <footer className="pt-3 border-t border-[#E4EDE8] dark:border-[#2A3631]">
          <div className="flex items-start gap-2 text-[12px] text-[#5C6B66] dark:text-[#8E9F98] leading-relaxed">
            <BookMarked className="w-3.5 h-3.5 mt-0.5 text-[#7FAF9B] flex-shrink-0" strokeWidth={1.75} />
            <span>Sources: {sheet.sources.join(' · ')}</span>
          </div>
        </footer>
      )}
    </div>
  );
}
