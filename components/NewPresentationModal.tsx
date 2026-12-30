'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Plus,
  Loader2,
  Upload,
  Sparkles,
  AlertCircle,
  FileText,
  Trash2,
} from 'lucide-react';
import { SPECIALTIES } from '@/lib/clinicalTaxonomy';
import { SUMMARY_SHEET_MAX_BYTES } from '@/lib/summarySheet';
import { createClient } from '@/lib/supabase/client';

const VERCEL_SAFE_UPLOAD_BYTES = 4 * 1024 * 1024;

const QUICK_SUGGESTIONS = [
  'Gout',
  'Polymyalgia Rheumatica',
  'BPPV',
  'Giant Cell Arteritis',
  "Bell's Palsy",
  'Carpal Tunnel Syndrome',
  'Balanitis',
  'Hyperkalaemia',
];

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
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = bitmapUrl;
    });
    const attempts = [
      { maxDim: 1320, quality: 0.8 },
      { maxDim: 1120, quality: 0.72 },
      { maxDim: 960, quality: 0.65 },
    ];
    let lastBlob: Blob | null = null;
    for (const cfg of attempts) {
      const scale = Math.min(1, cfg.maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', cfg.quality)
      );
      if (blob) {
        lastBlob = blob;
        if (blob.size <= VERCEL_SAFE_UPLOAD_BYTES) {
          const base = file.name.replace(/\.[^.]+$/, '') || 'red-whale';
          return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
        }
      }
    }
    if (lastBlob) {
      const base = file.name.replace(/\.[^.]+$/, '') || 'red-whale';
      return new File([lastBlob], `${base}.jpg`, { type: 'image/jpeg' });
    }
    return file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface NewPresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewPresentationModal({ isOpen, onClose }: NewPresentationModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('auto');
  const [optionalNotes, setOptionalNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSelectFile = (incoming: File | null | undefined) => {
    if (!incoming) return;
    setError(null);
    const lower = incoming.name.toLowerCase();
    const isPdf = incoming.type === 'application/pdf' || lower.endsWith('.pdf');
    const isImage =
      incoming.type.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(lower);
    if (!isPdf && !isImage) {
      setError('Please upload a PNG, JPG, WEBP image, or PDF.');
      return;
    }
    if (incoming.size > SUMMARY_SHEET_MAX_BYTES) {
      setError(`File is ${formatMb(incoming.size)} (max 20 MB).`);
      return;
    }
    setFile(incoming);
  };

  const resetAndClose = () => {
    setTitle('');
    setSpecialty('auto');
    setOptionalNotes('');
    setFile(null);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setError('Please enter a presentation topic name.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const fd = new FormData();
      fd.append('title', trimmed);
      fd.append('specialty', specialty);
      if (optionalNotes.trim()) {
        fd.append('optionalNotes', optionalNotes.trim());
      }

      if (file) {
        const prepared = file.type.startsWith('image/')
          ? await compressImageForUpload(file)
          : file;
        if (prepared.size > VERCEL_SAFE_UPLOAD_BYTES) {
          throw new Error(
            `File is ${formatMb(prepared.size)} (exceeds Vercel's ~4.5 MB limit). Try a screenshot of the key page(s).`
          );
        }
        fd.append('file', prepared);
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

      const res = await fetch('/api/create-presentation', {
        method: 'POST',
        headers,
        body: fd,
      });

      const raw = await res.text();
      let payload: any = null;
      try {
        payload = raw ? JSON.parse(raw) : null;
      } catch {
        payload = null;
      }

      if (!res.ok || !payload?.id) {
        const msg =
          payload?.error ||
          (res.status === 504
            ? 'Server timed out waiting for Claude Sonnet 5.5 (504).'
            : `HTTP ${res.status}: Could not create presentation.`);
        throw new Error(msg);
      }

      window.dispatchEvent(new CustomEvent('gp:documents_updated'));
      resetAndClose();
      router.push(`/doc/${payload.id}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to create presentation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2A3330]/20 dark:bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New presentation"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_20px_60px_rgba(42,51,48,0.16)] overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4EDE8] dark:border-[#2A3631] bg-[#F8FAF9] dark:bg-[#171E1B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[16.5px] font-bold text-[#2A3330] dark:text-[#E8EFEC]">
                New Presentation
              </h2>
              <p className="text-[12px] text-[#5C6B66] dark:text-[#8E9F98]">
                Generates UK-guideline Full Notes + 5-panel Summary Sheet
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C6B66] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] transition disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Topic Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="new-pres-title"
              className="block text-[12.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]"
            >
              Topic Name <span className="text-[#C97B92]">*</span>
            </label>
            <input
              ref={inputRef}
              id="new-pres-title"
              type="text"
              required
              disabled={submitting}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='e.g. "Gout", "Polymyalgia Rheumatica", "BPPV"'
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAF9] dark:bg-[#141A18] border border-[#DCE7E2] dark:border-[#2C3833] text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] outline-none focus:border-[#7FAF9B] focus:ring-2 focus:ring-[#7FAF9B]/20 transition disabled:opacity-60"
            />
            {/* Quick-fill suggestion chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={submitting}
                  onClick={() => setTitle(s)}
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-[#F1F6F3] dark:bg-[#222C28] hover:bg-[#E6F3EE] dark:hover:bg-[#2A3E36] text-[#424D49] dark:text-[#A3B3AC] hover:text-[#2B5446] dark:hover:text-[#CBE6DA] transition cursor-pointer disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Specialty Dropdown */}
          <div className="space-y-1.5">
            <label
              htmlFor="new-pres-specialty"
              className="block text-[12.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]"
            >
              Specialty <span className="text-[#6E7D77] font-normal">(optional)</span>
            </label>
            <select
              id="new-pres-specialty"
              disabled={submitting}
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAF9] dark:bg-[#141A18] border border-[#DCE7E2] dark:border-[#2C3833] text-[14px] text-[#2A3330] dark:text-[#E8EFEC] outline-none focus:border-[#7FAF9B] focus:ring-2 focus:ring-[#7FAF9B]/20 transition disabled:opacity-60"
            >
              <option value="auto">Auto-detect specialty</option>
              {SPECIALTIES.map((sp) => (
                <option key={sp.id} value={sp.label}>
                  {sp.label}
                </option>
              ))}
              <option value="General GP">General GP</option>
            </select>
          </div>

          {/* Extra Pearls / Local Notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="new-pres-notes"
              className="block text-[12.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]"
            >
              Extra Pearls / Local Notes{' '}
              <span className="text-[#6E7D77] font-normal">(optional)</span>
            </label>
            <textarea
              id="new-pres-notes"
              rows={3}
              disabled={submitting}
              value={optionalNotes}
              onChange={(e) => setOptionalNotes(e.target.value)}
              placeholder="Any conference pearls, West Herts referral quirks, or things you want woven in..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAF9] dark:bg-[#141A18] border border-[#DCE7E2] dark:border-[#2C3833] text-[13.5px] text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] outline-none focus:border-[#7FAF9B] focus:ring-2 focus:ring-[#7FAF9B]/20 transition resize-none disabled:opacity-60"
            />
          </div>

          {/* Optional Red Whale Dropzone */}
          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
              Red Whale PDF / Image{' '}
              <span className="text-[#6E7D77] font-normal">(optional)</span>
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
              className="hidden"
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
            />
            {file ? (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#E6F3EE]/80 dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4] flex-shrink-0" strokeWidth={1.75} />
                  <span className="text-[13px] font-medium text-[#2A3330] dark:text-[#E8EFEC] truncate">
                    {file.name}
                  </span>
                  <span className="text-[11px] text-[#5C6B66] dark:text-[#8E9F98] flex-shrink-0">
                    {formatMb(file.size)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setFile(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#7A3446] hover:bg-[#FDF2F4] transition cursor-pointer"
                  aria-label="Remove attached file"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => !submitting && fileRef.current?.click()}
                className={`rounded-xl border border-dashed px-4 py-3.5 text-center cursor-pointer transition ${
                  isDragging
                    ? 'border-[#7FAF9B] bg-[#E6F3EE]/70 dark:bg-[#22332C]'
                    : 'border-[#C4DDD3] dark:border-[#355246] bg-[#F8FAF9] dark:bg-[#141A18] hover:border-[#7FAF9B]'
                }`}
              >
                <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#424D49] dark:text-[#A3B3AC]">
                  <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                  <span>Drop a Red Whale GEMS sheet or click to attach</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-xs text-[#7A3446] dark:text-[#F4CFD9]">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EDF3F0] dark:border-[#26312D]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 min-h-[42px] rounded-xl border border-[#E4EDE8] dark:border-[#2A3631] text-[13.5px] font-medium text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition disabled:opacity-40 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || title.trim().length < 2}
              className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-[13.5px] font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#3D6A58] dark:text-[#98C7B4]" />
                  <span>Drafting UK-guideline notes &amp; pastel summary sheet…</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={2} />
                  <span>Create Presentation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
