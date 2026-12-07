'use client';

import * as React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, Copy, GripVertical, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface SortableItemShellProps {
  id: string;
  index: number;
  total: number;
  minItems: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}

export function SortableItemShell({
  id,
  index,
  total,
  minItems,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  children,
}: SortableItemShellProps) {
  const t = useTranslations('editor.editor');
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`editor-item-${index}`}
      className={cn(
        'rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4 transition-shadow',
        isDragging && 'z-20 shadow-md ring-2 ring-[var(--color-brand-primary)]'
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-divider)] pb-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`${t('dragHandle')} #${index + 1}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-full bg-[var(--color-plan-standard-bg)] px-2 text-xs font-extrabold text-[var(--color-brand-link)]">
            {index + 1}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-touch"
            disabled={index === 0}
            onClick={onMoveUp}
            aria-label={`${t('moveUp')} #${index + 1}`}
            data-testid={`item-move-up-${index}`}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-touch"
            disabled={index === total - 1}
            onClick={onMoveDown}
            aria-label={`${t('moveDown')} #${index + 1}`}
            data-testid={`item-move-down-${index}`}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-touch"
            onClick={onDuplicate}
            aria-label={`${t('duplicate')} #${index + 1}`}
            data-testid={`item-duplicate-${index}`}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-touch"
            disabled={total <= minItems}
            onClick={onDelete}
            aria-label={`${t('delete')} #${index + 1}`}
            data-testid={`item-delete-${index}`}
          >
            <Trash2
              className="h-4 w-4 text-[var(--color-feedback-wrong)]"
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {children}
    </div>
  );
}
