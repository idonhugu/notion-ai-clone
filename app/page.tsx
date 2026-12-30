'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/AppShell';
import { HomeDashboard } from '@/components/HomeDashboard';
import { Document } from '@/lib/types';
import { fetchAllDocuments } from '@/lib/api/documents';

export default function HomePage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAllDocuments()
      .then((docs) => {
        if (active && Array.isArray(docs)) {
          setDocuments(docs);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell onDocumentsLoaded={setDocuments}>
      <HomeDashboard documents={documents} loading={loading} />
    </AppShell>
  );
}
