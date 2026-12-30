'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import nextDynamic from 'next/dynamic';
import Link from 'next/link';
import { Loader2, ArrowLeft, Eye, FileText } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { PresentationView } from '@/components/PresentationView';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Document } from '@/lib/types';
import { fetchDocumentById } from '@/lib/api/documents';
import {
  isPresentationDoc,
  GP_HUB_ID,
  classifySpecialty,
  stripEmojis,
  recordRecentlyViewed,
} from '@/lib/clinicalTaxonomy';

const Editor = nextDynamic(() => import('@/components/Editor'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
    </div>
  ),
});

function DocumentContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const router = useRouter();
  const initialMode = searchParams?.get('mode') === 'akt' ? 'akt' : 'clinic';

  const [document, setDocument] = useState<Document | null>(null);
  const [parentDocument, setParentDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDoc() {
      if (!id) return;
      setLoading(true);
      setNotFound(false);
      setIsEditingNotes(false);

      // If user visits the legacy GP Common Presentations hub index URL, route straight to the new homepage
      if (id === GP_HUB_ID) {
        router.replace('/');
        return;
      }

      try {
        const { document: docData, parentDocument: parentData } = await fetchDocumentById(id);

        if (!isMounted) return;

        if (docData) {
          setDocument(docData);
          setParentDocument(parentData);
          setNotFound(false);
          recordRecentlyViewed({
            id: docData.id,
            title: stripEmojis(docData.title || 'Untitled'),
            specialtyId: classifySpecialty(docData.title || ''),
          });
        } else {
          setNotFound(true);
        }
      } catch (err) {
        console.error('Error loading doc:', err);
        if (isMounted) setNotFound(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDoc();

    return () => {
      isMounted = false;
    };
  }, [id, router]);

  if (loading) {
    return (
      <AppShell activeDocId={id}>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
        </div>
      </AppShell>
    );
  }

  if (notFound || !document) {
    return (
      <AppShell activeDocId={id}>
        <div className="flex flex-col items-center justify-center p-8 text-center min-h-[65vh]">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Page not found
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mb-6">
            This presentation or note may have been archived or moved.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#0F766E] text-white text-sm font-medium hover:bg-[#115E59] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </AppShell>
    );
  }

  const showPresentationView = isPresentationDoc(document) && !isEditingNotes;

  return (
    <AppShell activeDocId={document.id} initialDoc={document}>
      {showPresentationView ? (
        <ErrorBoundary
          fallbackTitle="Presentation View Error"
          fallbackMessage="Could not render this clinical presentation."
        >
          <PresentationView
            document={document}
            initialMode={initialMode}
            onOpenEditor={() => setIsEditingNotes(true)}
          />
        </ErrorBoundary>
      ) : (
        <div>
          {isPresentationDoc(document) && isEditingNotes && (
            <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-3">
              <button
                onClick={() => setIsEditingNotes(false)}
                className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition"
              >
                <Eye className="w-4 h-4" />
                Back to Clinic / AKT view
              </button>
            </div>
          )}
          <ErrorBoundary
            fallbackTitle="Clinical Notes Error"
            fallbackMessage="Could not render the notes editor for this page."
          >
            <Editor
              key={document.id}
              document={document}
              parentDocument={parentDocument}
              onDelete={() => {
                router.push('/');
              }}
              onUpdateDocument={(updated) => {
                setDocument((prev) => (prev ? { ...prev, ...updated } : null));
              }}
            />
          </ErrorBoundary>
        </div>
      )}
    </AppShell>
  );
}

export default function DocumentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
        </div>
      }
    >
      <DocumentContent />
    </Suspense>
  );
}
