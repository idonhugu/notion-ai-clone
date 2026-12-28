'use client';

import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { Home, Plus, SunMoon } from 'lucide-react';
import { CLINICAL_TOOLS } from '@/lib/clinicalToolNav';
import { useToolActions } from './useToolActions';
import { useTheme } from './ThemeProvider';
import type { Document } from '@/lib/types';

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: Document[];
  onCreatePage: () => void;
}

export function CommandMenu({ open, onOpenChange, documents, onCreatePage }: CommandMenuProps) {
  const router = useRouter();
  const tools = useToolActions();
  const { toggleTheme } = useTheme();

  const run = (action: () => void) => () => {
    onOpenChange(false);
    action();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search pages, tools and actions"
      overlayClassName="command-overlay"
      contentClassName="command-content"
    >
      <Command.Input placeholder="Search pages, tools and actions" />
      <Command.List>
        <Command.Empty>No matches. Try a condition, drug or page title.</Command.Empty>

        <Command.Group heading="Clinical tools">
          {CLINICAL_TOOLS.map(({ key, label, hint, icon: Icon }) => (
            <Command.Item key={key} value={label} keywords={[hint]} onSelect={run(tools[key])}>
              <Icon className="w-4 h-4" />
              <span className="flex-1 truncate">{label}</span>
              <span className="command-hint">{hint}</span>
            </Command.Item>
          ))}
        </Command.Group>

        {documents.length > 0 && (
          <Command.Group heading="Pages">
            {documents.map((doc) => (
              <Command.Item
                key={doc.id}
                value={doc.id}
                keywords={[doc.title || 'Untitled']}
                onSelect={run(() => router.push(`/doc/${doc.id}`))}
              >
                <span aria-hidden="true" className="w-4 text-center">{doc.icon || '📄'}</span>
                <span className="flex-1 truncate">{doc.title || 'Untitled'}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading="Actions">
          <Command.Item onSelect={run(onCreatePage)}>
            <Plus className="w-4 h-4" />
            New page
          </Command.Item>
          <Command.Item onSelect={run(() => router.push('/'))}>
            <Home className="w-4 h-4" />
            Go home
          </Command.Item>
          <Command.Item onSelect={run(toggleTheme)}>
            <SunMoon className="w-4 h-4" />
            Switch light or dark mode
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
