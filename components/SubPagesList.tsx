'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Plus,
  Loader2,
  ChevronRight,
  ExternalLink,
  Trash2,
  FolderOpen,
  Stethoscope,
  Sparkles,
  X,
} from 'lucide-react';
import { createDocument, updateDocument } from '@/lib/api/documents';
import { Document } from '@/lib/types';

interface SubPagesListProps {
  currentDocId: string;
  onSubpagesCountChange?: (count: number) => void;
  onClose?: () => void;
}

export function SubPagesList({
  currentDocId,
  onSubpagesCountChange,
  onClose,
}: SubPagesListProps) {
  const [subpages, setSubpages] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    async function fetchSubpages() {
      try {
        const res = await fetch(`/api/documents?parent_id=${currentDocId}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data)) {
            setSubpages(data);
            if (onSubpagesCountChange) {
              onSubpagesCountChange(data.length);
            }
          }
        }
      } catch (err) {
        console.error('Error fetching subpages:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (currentDocId) {
      fetchSubpages();
    }

    const handleRefresh = (e: any) => {
      if (!e?.detail?.parent_id || e?.detail?.parent_id === currentDocId) {
        fetchSubpages();
      }
    };

    window.addEventListener('notion:doc_created', handleRefresh);
    window.addEventListener('notion:doc_updated', handleRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('notion:doc_created', handleRefresh);
      window.removeEventListener('notion:doc_updated', handleRefresh);
    };
  }, [currentDocId]);

  const handleCreateSubpage = async () => {
    setIsCreating(true);
    try {
      const created = await createDocument({
        title: 'Untitled Sub-page',
        parent_id: currentDocId,
        user_id: 'admin-user',
        icon: '📄',
        is_favorite: false,
        is_archived: false,
        content: [],
        attachments: [],
      });

      if (created?.id) {
        router.push(`/doc/${created.id}`);
      }
    } catch (err) {
      console.error('Failed to create subpage:', err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteSubpage = async (e: React.MouseEvent, subId: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await updateDocument(subId, { is_archived: true });
      setSubpages((prev) => prev.filter((p) => p.id !== subId));
    } catch (err) {
      console.error('Failed to archive subpage:', err);
    }
  };

  return (
    <div className="my-6 pt-4 border-t border-[#DCE7E2] dark:border-[#2C3833]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-4 h-4 text-[#3D6A58] dark:text-[#98C7B4]" />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Linked Notes ({subpages.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('notion:open_ai_presentation_modal'));
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#3D6A58] dark:text-[#98C7B4] bg-[#E6F3EE] dark:bg-[#22332C] hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-[#C4DDD3] dark:border-[#355246] transition"
            title="Use AI to generate a clinical presentation with NICE CKS guidance"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Add Presentation (AI)</span>
          </button>

          <button
            onClick={handleCreateSubpage}
            disabled={isCreating}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-[#DCE7E2] dark:border-[#2C3833] transition"
          >
            {isCreating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Plus className="w-3 h-3" />
            )}
            <span>New Note</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition ml-1"
              title="Hide sub-pages section"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2 py-3 text-xs text-neutral-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Loading nested documents...</span>
        </div>
      )}

      {/* Empty State */}
      {!loading && subpages.length === 0 && (
        <div className="p-4 rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-[#1f1f1f]/30 flex flex-col items-center justify-center text-center">
          <FileText className="w-5 h-5 text-neutral-300 dark:text-neutral-600 mb-1.5" />
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            No nested documents inside this note yet.
          </p>
          <button
            onClick={handleCreateSubpage}
            disabled={isCreating}
            className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-medium mt-1 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add a document within this note</span>
          </button>
        </div>
      )}

      {/* Grid of Sub-pages */}
      {!loading && subpages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {subpages.map((sub) => (
            <Link
              key={sub.id}
              href={`/doc/${sub.id}`}
              className="group relative flex items-center justify-between p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#202020] hover:border-purple-300 dark:hover:border-purple-800/80 hover:shadow-sm transition"
            >
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 inline-flex items-center justify-center flex-shrink-0">
                  <FileText className="w-3.5 h-3.5" />
                </span>
                <div className="truncate">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-[#3D6A58] dark:group-hover:text-teal-300 transition truncate">
                    {(sub.title || 'Untitled').replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, '').trim() || 'Untitled'}
                  </div>
                  <div className="text-[10px] text-neutral-400">
                    Updated {new Date(sub.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => handleDeleteSubpage(e, sub.id)}
                  title="Archive subpage"
                  className="p-1 rounded text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
