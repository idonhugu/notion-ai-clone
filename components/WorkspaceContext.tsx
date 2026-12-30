'use client';

import { createContext, useContext } from 'react';
import type { Document } from '@/lib/types';

interface WorkspaceValue {
  documents: Document[];
  loading: boolean;
  openCommandMenu: () => void;
  createPage: () => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceValue>({
  documents: [],
  loading: true,
  openCommandMenu: () => {},
  createPage: async () => {},
});

export const useWorkspace = () => useContext(WorkspaceContext);
