'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  ChevronRight,
  ChevronDown,
  Trash2,
  Star,
  Sparkles,
  FileText,
  Menu,
  X,
  LogOut,
  FolderPlus,
  LayoutTemplate,
  Archive,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { Document, DocumentNode } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { createDocument } from '@/lib/api/documents';
import { SearchModal } from './SearchModal';
import { TemplatesModal, Template } from './TemplatesModal';
import { TrashModal } from './TrashModal';
import { useClinicalTools } from './ClinicalToolsContext';
import { CLINICAL_TOOLS, type ClinicalToolKey } from '@/lib/clinicalToolNav';

interface SidebarProps {
  documents: Document[];
  onDocumentCreated?: (doc: Document) => void;
  onDocumentDeleted?: (id: string) => void;
  onRestoreDocument?: (id: string) => void;
  onPermanentDeleteDocument?: (id: string) => void;
  onToggleFavorite?: (id: string, isFav: boolean) => void;
  userEmail?: string | null;
}

export function Sidebar({
  documents,
  onDocumentCreated,
  onDocumentDeleted,
  onRestoreDocument,
  onPermanentDeleteDocument,
  onToggleFavorite,
  userEmail,
}: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const {
    openEvidence,
    openInteractions,
    openPdfGuideline,
    openDermEvidence,
    openAccurx,
    openPatientExplainer,
    openPathology,
  } = useClinicalTools();

  const toolActions: Record<ClinicalToolKey, () => void> = {
    evidence: openEvidence,
    interactions: openInteractions,
    pathology: openPathology,
    guidelines: () => openPdfGuideline(),
    derm: openDermEvidence,
    accurx: openAccurx,
    explainer: openPatientExplainer,
  };

  const navRow =
    'w-full flex items-center gap-2.5 px-2 h-8 rounded-md text-[13px] text-left text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer';
  const groupLabel = 'px-2 mb-1 text-xs font-medium text-neutral-500';

  // Listen for Cmd+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Build tree from flat documents
  const buildTree = (docs: Document[]): DocumentNode[] => {
    const map = new Map<string, DocumentNode>();
    const roots: DocumentNode[] = [];

    docs.forEach((doc) => {
      map.set(doc.id, { ...doc, children: [] });
    });

    docs.forEach((doc) => {
      const node = map.get(doc.id)!;
      if (doc.parent_id && map.has(doc.parent_id)) {
        map.get(doc.parent_id)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  };

  const activeDocuments = documents.filter((d) => !d.is_archived);
  const archivedDocuments = documents.filter((d) => d.is_archived);
  const tree = buildTree(activeDocuments);
  const favorites = activeDocuments.filter((d) => d.is_favorite);

  // Create a new document in Supabase
  const handleCreateDocument = async (parentId?: string | null, initialData?: { title: string; icon?: string; content?: any[] }) => {
    try {
      const newDocPayload = {
        title: initialData?.title || 'Untitled',
        content: initialData?.content || [],
        parent_id: parentId || null,
        is_favorite: false,
        is_archived: false,
        icon: initialData?.icon || '📄',
        cover_image: null,
      };

      const createdDoc = await createDocument(newDocPayload);

      if (parentId) {
        setExpandedNodes((prev) => ({ ...prev, [parentId]: true }));
      }

      if (onDocumentCreated) {
        onDocumentCreated(createdDoc);
      }

      router.push(`/doc/${createdDoc.id}`);
      setIsMobileOpen(false);
    } catch (err) {
      console.error('Create page error:', err);
    }
  };

  const handleApplyTemplate = (tmpl: Template) => {
    handleCreateDocument(null, {
      title: tmpl.title,
      icon: tmpl.icon,
      content: tmpl.blocks,
    });
  };

  const handleSignOut = async () => {
    document.cookie = 'notion_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('notion_user');
      } catch {}
    }
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  // Render recursive tree item
  const renderTreeItem = (node: DocumentNode, depth = 0) => {
    const isActive = pathname === `/doc/${node.id}`;
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = !!expandedNodes[node.id];

    return (
      <div key={node.id} className="select-none text-[13px]">
        <div
          className={`group flex items-center justify-between min-h-8 px-2 rounded-md transition cursor-pointer my-0.5 ${
            isActive
              ? 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium'
              : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          <div
            className="flex items-center gap-1.5 flex-1 truncate"
            onClick={() => {
              router.push(`/doc/${node.id}`);
              setIsMobileOpen(false);
            }}
          >
            {/* Expand / Collapse arrow */}
            <button
              onClick={(e) => toggleExpand(node.id, e)}
              className={`p-0.5 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 ${
                hasChildren ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3 text-neutral-400" />
              ) : (
                <ChevronRight className="w-3 h-3 text-neutral-400" />
              )}
            </button>

            <span className="text-sm">{node.icon || '📄'}</span>
            <span className="truncate">{node.title || 'Untitled'}</span>
          </div>

          {/* Action buttons on hover */}
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            {/* Add subpage */}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleCreateDocument(node.id);
              }}
              title="Add a sub-page"
              className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700"
            >
              <Plus className="w-3 h-3" />
            </button>

            {/* Favorite toggle */}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onToggleFavorite) onToggleFavorite(node.id, !node.is_favorite);
              }}
              title={node.is_favorite ? 'Remove favorite' : 'Add to favorites'}
              className="p-1 rounded text-neutral-400 hover:text-amber-500 hover:bg-neutral-200 dark:hover:bg-neutral-700"
            >
              <Star
                className={`w-3 h-3 ${node.is_favorite ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>

            {/* Archive / Delete button */}
            {onDocumentDeleted && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDocumentDeleted(node.id);
                }}
                title="Archive to trash"
                className="p-1 rounded text-neutral-400 hover:text-red-500 hover:bg-neutral-200 dark:hover:bg-neutral-700"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Nested children */}
        {hasChildren && isExpanded && (
          <div>{node.children!.map((child) => renderTreeItem(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#fbfbfa] dark:bg-[#1a1a1a] border-r border-neutral-200/80 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 select-none transition-colors">
      {/* Top Workspace Header */}
      <div className="flex items-center justify-between p-3.5 border-b border-neutral-200/60 dark:border-neutral-800">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
            L
          </div>
          <span className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
            Laksha&apos;s WorkSpace
          </span>
        </Link>
        <button
          onClick={() => setIsMobileOpen(false)}
          className="md:hidden p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Navigation Actions */}
      <div className="px-2 pt-2 space-y-px">
        <button type="button" onClick={() => handleCreateDocument()} className={navRow}>
          <Plus className="w-4 h-4" />
          <span>New page</span>
        </button>
        <button type="button" onClick={() => setIsSearchOpen(true)} className={navRow}>
          <Search className="w-4 h-4" />
          <span className="flex-1">Search</span>
          <kbd className="text-[11px] font-sans text-neutral-400">⌘K</kbd>
        </button>
        <button type="button" onClick={() => setIsTemplatesOpen(true)} className={navRow}>
          <LayoutTemplate className="w-4 h-4" />
          <span>Templates</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setIsSyncing(true);
            if (typeof window !== 'undefined') {
              try {
                localStorage.removeItem('notion_ai_docs');
              } catch {}
            }
            window.dispatchEvent(new CustomEvent('notion:sync_requested'));
            setTimeout(() => setIsSyncing(false), 800);
          }}
          className={navRow}
          title="Force-sync workspace with cloud database"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {/* Scrollable Tree Section */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-2 pt-5 pb-3 space-y-5">
        <nav aria-label="Clinical tools" className="space-y-px">
          <div className={groupLabel}>Clinical tools</div>
          {CLINICAL_TOOLS.map(({ key, label, hint, icon: Icon }) => (
            <button
              key={key}
              type="button"
              title={hint}
              onClick={() => {
                toolActions[key]();
                setIsMobileOpen(false);
              }}
              className={navRow}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        {/* Favorites section */}
        {favorites.length > 0 && (
          <div>
            <div className="px-2 mb-1 text-xs font-medium text-neutral-500">
              Favorites
            </div>
            {favorites.map((fav) => (
              <Link
                key={`fav_${fav.id}`}
                href={`/doc/${fav.id}`}
                onClick={() => setIsMobileOpen(false)}
                className={`flex items-center justify-between h-8 px-2 rounded-md text-[13px] transition-colors ${
                  pathname === `/doc/${fav.id}`
                    ? 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-sm">{fav.icon || '📄'}</span>
                  <span className="truncate">{fav.title || 'Untitled'}</span>
                </div>
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              </Link>
            ))}
          </div>
        )}

        {/* Workspace Pages Tree */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <span className="text-xs font-medium text-neutral-500">
              Pages
            </span>
            <button
              onClick={() => handleCreateDocument()}
              title="Add a page"
              className="p-0.5 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {tree.length === 0 ? (
            <div className="px-2 py-4 text-center text-xs text-neutral-400">
              No pages yet. Click &ldquo;New Page&rdquo; or &ldquo;Templates&rdquo; to start.
            </div>
          ) : (
            tree.map((node) => renderTreeItem(node, 0))
          )}
        </div>
      </div>

      {/* Trash button */}
      <div className="px-2 pb-2">
        <button
          onClick={() => setIsTrashOpen(true)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-neutral-500 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition"
        >
          <div className="flex items-center gap-2">
            <Trash2 className="w-3.5 h-3.5 text-neutral-400" />
            <span>Trash</span>
          </div>
          {archivedDocuments.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-500">
              {archivedDocuments.length}
            </span>
          )}
        </button>
      </div>

      {/* Footer User Info & Sign Out */}
      <div className="p-3 border-t border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500">
        <div className="truncate max-w-[150px]">
          <div className="font-semibold text-neutral-800 dark:text-neutral-200 truncate flex items-center gap-1.5">
            <span>{userEmail || 'Laksha'}</span>
          </div>
          <div className="text-[10px] text-neutral-400">Laksha&apos;s WorkSpace</div>
        </div>
        <button
          onClick={handleSignOut}
          title="Sign out"
          className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-400 hover:text-red-500 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        documents={activeDocuments}
      />

      {/* Templates Modal */}
      <TemplatesModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />

      {/* Trash Modal */}
      <TrashModal
        isOpen={isTrashOpen}
        onClose={() => setIsTrashOpen(false)}
        archivedDocuments={archivedDocuments}
        onRestore={onRestoreDocument || (() => {})}
        onPermanentDelete={onPermanentDeleteDocument || (() => {})}
      />
    </div>
  );

  return (
    <>
      {/* Mobile Hamburger Button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="md:hidden fixed top-3 left-3 z-40 p-1.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm text-neutral-700 dark:text-neutral-300"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 h-screen sticky top-0 flex-shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
