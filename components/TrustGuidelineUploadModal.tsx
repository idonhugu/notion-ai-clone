'use client';

import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  TRUST_DEPARTMENTS,
  TRUST_GUIDELINE_MAX_BYTES,
  TrustGuideline,
  titleFromFilename,
} from '@/lib/trustGuidelines';

interface TrustGuidelineUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  accessToken: string;
  defaultDepartment?: string;
  onUploaded: (guideline: TrustGuideline) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function TrustGuidelineUploadModal({
  isOpen,
  onClose,
  accessToken,
  defaultDepartment,
  onUploaded,
}: TrustGuidelineUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState<string>(
    defaultDepartment && defaultDepartment !== 'All' ? defaultDepartment : 'Acute Medicine'
  );
  const [refCode, setRefCode] = useState('');
  const [reviewDate, setReviewDate] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setFile(null);
    setTitle('');
    setRefCode('');
    setReviewDate('');
    setError(null);
    setIsDragging(false);
    setSubmitting(false);
    onClose();
  };

  const acceptFile = (candidate: File | null | undefined) => {
    setError(null);
    if (!candidate) return;
    const isPdf =
      candidate.type === 'application/pdf' ||
      candidate.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Only PDF files can be uploaded.');
      return;
    }
    if (candidate.size > TRUST_GUIDELINE_MAX_BYTES) {
      setError('File exceeds the 50 MB maximum size.');
      return;
    }
    setFile(candidate);
    if (!title.trim()) {
      setTitle(titleFromFilename(candidate.name));
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    acceptFile(dropped);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please drop or select a PDF file.');
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim() || titleFromFilename(file.name));
      formData.append('department', department);
      if (refCode.trim()) formData.append('ref_code', refCode.trim());
      if (reviewDate.trim()) formData.append('review_date', reviewDate.trim());

      const res = await fetch('/api/trust-guidelines', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      const payload = await res.json();
      if (!res.ok || !payload?.guideline) {
        throw new Error(payload?.error || 'Upload failed.');
      }

      onUploaded(payload.guideline as TrustGuideline);
      resetAndClose();
    } catch (err: any) {
      setError(err?.message || 'Could not upload PDF. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload Trust Guideline PDF"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#131C2E] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-[16px] font-bold text-slate-900 dark:text-white">
              Upload Trust Guideline PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Stored privately in encrypted Supabase Storage (RLS protected)
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Drag-and-Drop PDF Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
              isDragging
                ? 'border-[#0F766E] bg-teal-50/70 dark:bg-teal-950/40'
                : file
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 hover:border-[#0F766E]/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => acceptFile(e.target.files?.[0])}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3 text-left">
                <span className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 inline-flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[300px]">
                    {file.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {formatFileSize(file.size)} · Click to replace PDF
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-300 inline-flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Drop your BUZZ PDF here, or click to browse
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  PDF only · up to 50 MB
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="tg-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Guideline Title
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="tg-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Management of Acute Hyperkalaemia"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[14.5px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0F766E]"
              />
            </div>
          </div>

          {/* Department */}
          <div>
            <label
              htmlFor="tg-department"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Department
            </label>
            <select
              id="tg-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[14.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0F766E]"
            >
              {TRUST_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Ref Code + Review Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tg-ref"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Ref Code <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="tg-ref"
                type="text"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                placeholder="e.g. WHHT:MM001"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[14px] font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label
                htmlFor="tg-review"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Review Date <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="tg-review"
                type="date"
                value={reviewDate}
                onChange={(e) => setReviewDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[14px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0F766E]"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={submitting}
              className="px-4 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold shadow-sm transition disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Save Guideline
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
