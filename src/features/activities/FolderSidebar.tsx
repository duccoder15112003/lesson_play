'use client';

import * as React from 'react';
import { Folder, FolderOpen, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FolderDto } from '@/features/activities/folder-service';
import { cn } from '@/lib/utils';

export interface FolderSidebarProps {
  folders: readonly FolderDto[];
  selectedFolderId: string | null;
  totalOwnedCount: number;
  countByFolderId: ReadonlyMap<string, number>;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: () => void;
  onRenameFolder: (folder: FolderDto) => void;
  onDeleteFolder: (folder: FolderDto) => void;
}

const ALL_FOLDERS_VALUE = '__all__';

export function FolderSidebar({
  folders,
  selectedFolderId,
  totalOwnedCount,
  countByFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderSidebarProps) {
  const t = useTranslations('activities.folders');
  const tRoot = useTranslations('activities');

  const selectedFolder = selectedFolderId
    ? folders.find((f) => f.id === selectedFolderId) ?? null
    : null;

  return (
    <>
      {/* Mobile Folder Selector (< lg) */}
      <div className="flex flex-wrap items-center gap-2 lg:hidden">
        <div className="min-w-[200px] flex-1">
          <Select
            value={selectedFolderId ?? ALL_FOLDERS_VALUE}
            onValueChange={(value) =>
              onSelectFolder(value === ALL_FOLDERS_VALUE ? null : value)
            }
          >
            <SelectTrigger
              aria-label={t('mobileLabel')}
              data-testid="mobile-folder-select"
              className="h-11 bg-[var(--color-surface-card)]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FOLDERS_VALUE}>
                {t('allFolders')} ({totalOwnedCount})
              </SelectItem>
              {folders.map((folder) => (
                <SelectItem key={folder.id} value={folder.id}>
                  {folder.name} ({countByFolderId.get(folder.id) ?? 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedFolder && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11"
              aria-label={t('renameAction', { name: selectedFolder.name })}
              onClick={() => onRenameFolder(selectedFolder)}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 text-[var(--color-feedback-wrong)]"
              aria-label={t('deleteAction', { name: selectedFolder.name })}
              onClick={() => onDeleteFolder(selectedFolder)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {/* Desktop Sidebar (>= lg) */}
      <aside
        aria-label={t('heading')}
        data-testid="folders-sidebar"
        className="hidden w-[250px] shrink-0 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3 lg:block"
      >
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('heading')}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCreateFolder}
            data-testid="sidebar-new-folder-btn"
            className="h-8 gap-1 px-2 text-xs font-bold text-[var(--color-brand-link)]"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tRoot('newFolder')}</span>
          </Button>
        </div>

        <nav className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectFolder(null)}
            data-testid="folder-item-all"
            aria-current={selectedFolderId === null ? 'true' : undefined}
            className={cn(
              'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
              selectedFolderId === null
                ? 'bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]'
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t('allFolders')}</span>
            </span>
            <span className="text-xs tabular-nums text-[var(--color-text-secondary)]">
              {totalOwnedCount}
            </span>
          </button>

          {folders.map((folder) => {
            const isSelected = selectedFolderId === folder.id;
            const itemCount = countByFolderId.get(folder.id) ?? 0;

            return (
              <div
                key={folder.id}
                data-testid={`folder-row-${folder.id}`}
                className={cn(
                  'group flex items-center gap-1 rounded-[6px] pr-1 transition-colors',
                  isSelected
                    ? 'bg-[var(--color-plan-standard-bg)]'
                    : 'hover:bg-[var(--color-surface-muted)]'
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectFolder(folder.id)}
                  data-testid={`folder-item-${folder.id}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                    isSelected
                      ? 'text-[var(--color-brand-link)]'
                      : 'text-[var(--color-text-primary)]'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="text-xs tabular-nums text-[var(--color-text-secondary)]">
                    {itemCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onRenameFolder(folder)}
                  aria-label={t('renameAction', { name: folder.name })}
                  data-testid={`rename-folder-btn-${folder.id}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[var(--color-text-secondary)] opacity-80 transition hover:bg-[var(--color-surface-card)] hover:text-[var(--color-text-primary)] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] group-hover:opacity-100 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteFolder(folder)}
                  aria-label={t('deleteAction', { name: folder.name })}
                  data-testid={`delete-folder-btn-${folder.id}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[var(--color-text-secondary)] opacity-80 transition hover:bg-red-50 hover:text-[var(--color-feedback-wrong)] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] group-hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
