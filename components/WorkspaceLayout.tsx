'use client';

import React from 'react';
import { AppShell } from './AppShell';
import { Document } from '@/lib/types';
import { DEFAULT_STARTER_DOC } from '@/lib/api/documents';

interface WorkspaceLayoutProps {
  children: React.ReactNode;
  activeDocId?: string;
  initialDoc?: Document;
}

/**
 * Legacy compatibility wrapper — routes everything through the new AMBOSS-style AppShell
 * with zero Notion sidebar or monochrome workspace chrome.
 */
export function WorkspaceLayout({
  children,
  activeDocId,
  initialDoc,
}: WorkspaceLayoutProps) {
  return (
    <AppShell activeDocId={activeDocId} initialDoc={initialDoc}>
      {children}
    </AppShell>
  );
}

export { DEFAULT_STARTER_DOC };
