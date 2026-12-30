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
      className="fixed inset-0 z-50 bg-[#141A18]/45 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload Trust Guideline PDF"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1C2421] rounded-2xl border border-[#DCE7E2] dark:border-[#2C3833] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE7E2] dark:border-[#2C3833]">
          <div>
            <h2 className="text-[16px] font-bold text-[#2A3330] dark:text-[#E8EFEC]">
              Upload Trust Guideline PDF
            </h2>
            <p className="text-xs text-[#424D49] dark:text-[#A3B3AC] mt-0.5">
              Stored privately in encrypted Supabase Storage (RLS protected)
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#5C6B66] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition cursor-pointer"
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
                ? 'border-[#7FAF9B] bg-[#E6F3EE]/80 dark:bg-[#22332C]'
                : file
                ? 'border-[#7FAF9B] bg-[#E6F3EE]/50 dark:bg-[#22332C]/60'
                : 'border-[#C4DDD3] dark:border-[#355246] bg-[#F8FAF9] dark:bg-[#222C28]/60 hover:border-[#7FAF9B]'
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
                <span className="w-10 h-10 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#2A3330] dark:text-[#E8EFEC] truncate max-w-[300px]">
                    {file.name}
                  </div>
                  <div className="text-xs text-[#424D49] dark:text-[#A3B3AC]">
                    {formatFileSize(file.size)} · Click to replace PDF
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="w-11 h-11 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] text-[#3D6A58] dark:text-[#98C7B4] inline-flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#2A3330] dark:text-[#E8EFEC]">
                  Drop your BUZZ PDF here, or click to browse
                </p>
                <p className="text-xs text-[#424D49] dark:text-[#A3B3AC]">
                  PDF only · up to 50 MB
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="tg-title"
              className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1.5"
            >
              Guideline Title
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-[#7FAF9B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="tg-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Management of Acute Hyperkalaemia"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
              />
            </div>
          </div>

          {/* Department */}
          <div>
            <label
              htmlFor="tg-department"
              className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1.5"
            >
              Department
            </label>
            <select
              id="tg-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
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
                className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1.5"
              >
                Ref Code <span className="text-[#6E7D77] font-normal">(optional)</span>
              </label>
              <input
                id="tg-ref"
                type="text"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                placeholder="e.g. WHHT:MM001"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-[14px] font-mono text-[#2A3330] dark:text-[#E8EFEC] placeholder:text-[#6E7D77] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
              />
            </div>

            <div>
              <label
                htmlFor="tg-review"
                className="block text-xs font-semibold text-[#2A3330] dark:text-[#CFE0D9] mb-1.5"
              >
                Review Date <span className="text-[#6E7D77] font-normal">(optional)</span>
              </label>
              <input
                id="tg-review"
                type="date"
                value={reviewDate}
                onChange={(e) => setReviewDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] bg-[#F8FAF9] dark:bg-[#222C28] text-[14px] text-[#2A3330] dark:text-[#E8EFEC] focus:outline-none focus:ring-2 focus:ring-[#7FAF9B]/25 focus:border-[#7FAF9B]"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F8E1E7]/70 dark:bg-[#3A252B] border border-[#EAC6D0] dark:border-[#57353F] text-xs text-[#8F4358] dark:text-[#F4CFD9]">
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
              className="px-4 min-h-[44px] rounded-xl border border-[#DCE7E2] dark:border-[#2C3833] text-sm font-medium text-[#424D49] dark:text-[#A3B3AC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-xl bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:hover:bg-[#2B433A] dark:border-[#7FAF9B]/70 dark:text-[#E8EFEC] text-sm font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" />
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
