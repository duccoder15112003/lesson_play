'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FolderDto } from '@/features/activities/folder-service';
import type { ActivityDto } from '@/features/activities/service';

const NO_FOLDER_VALUE = '__none__';

export interface FolderFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'rename';
  folder: FolderDto | null;
  onSubmit: (name: string) => Promise<boolean>;
}

export function FolderFormDialog({
  open,
  onOpenChange,
  mode,
  folder,
  onSubmit,
}: FolderFormDialogProps) {
  const t = useTranslations('activities.folders');
  const td = useTranslations('activities.dialogs');

  const [name, setName] = React.useState(folder?.name ?? '');
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    const ok = await onSubmit(trimmed);
    setSubmitting(false);
    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="folder-form-dialog">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? t('createTitle') : t('renameTitle')}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create' ? t('createDescription') : t('renameDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="folder-name-input">{t('nameLabel')}</Label>
            <Input
              id="folder-name-input"
              data-testid="folder-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              maxLength={80}
              required
              autoFocus
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {td('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={submitting || name.trim().length === 0}
              data-testid="folder-form-submit-btn"
            >
              {submitting
                ? td('saving')
                : mode === 'create'
                  ? t('createSubmit')
                  : t('renameSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface DeleteFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: FolderDto;
  onConfirm: () => Promise<boolean>;
}

export function DeleteFolderDialog({
  open,
  onOpenChange,
  folder,
  onConfirm,
}: DeleteFolderDialogProps) {
  const t = useTranslations('activities.folders');
  const td = useTranslations('activities.dialogs');
  const [submitting, setSubmitting] = React.useState(false);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    const ok = await onConfirm();
    setSubmitting(false);
    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="delete-folder-dialog">
        <DialogHeader>
          <DialogTitle>{t('deleteTitle')}</DialogTitle>
          <DialogDescription>
            {t('deleteDescription', { name: folder.name })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {td('cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={handleConfirm}
            data-testid="delete-folder-confirm-btn"
          >
            {submitting ? td('deleting') : t('deleteConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface RenameActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: ActivityDto;
  onSubmit: (title: string) => Promise<boolean>;
}

export function RenameActivityDialog({
  open,
  onOpenChange,
  activity,
  onSubmit,
}: RenameActivityDialogProps) {
  const td = useTranslations('activities.dialogs');
  const [title, setTitle] = React.useState(activity.title);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    const ok = await onSubmit(trimmed);
    setSubmitting(false);
    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="rename-activity-dialog">
        <DialogHeader>
          <DialogTitle>{td('renameTitle')}</DialogTitle>
          <DialogDescription>{td('renameDescription')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rename-activity-input">{td('titleLabel')}</Label>
            <Input
              id="rename-activity-input"
              data-testid="rename-activity-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={td('titlePlaceholder')}
              maxLength={160}
              required
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {td('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={submitting || title.trim().length === 0}
              data-testid="rename-activity-submit-btn"
            >
              {submitting ? td('saving') : td('renameSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface MoveToFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: ActivityDto;
  folders: readonly FolderDto[];
  onSubmit: (folderId: string | null) => Promise<boolean>;
}

export function MoveToFolderDialog({
  open,
  onOpenChange,
  activity,
  folders,
  onSubmit,
}: MoveToFolderDialogProps) {
  const td = useTranslations('activities.dialogs');
  const tf = useTranslations('activities.folders');
  const [selectedFolder, setSelectedFolder] = React.useState<string>(
    activity.folderId ?? NO_FOLDER_VALUE
  );
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const ok = await onSubmit(
      selectedFolder === NO_FOLDER_VALUE ? null : selectedFolder
    );
    setSubmitting(false);
    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="move-to-folder-dialog">
        <DialogHeader>
          <DialogTitle>{td('moveTitle')}</DialogTitle>
          <DialogDescription>
            {td('moveDescription', { title: activity.title })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="move-folder-select">{td('folderLabel')}</Label>
            <Select value={selectedFolder} onValueChange={setSelectedFolder}>
              <SelectTrigger
                id="move-folder-select"
                data-testid="move-folder-select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_FOLDER_VALUE}>{tf('unfiled')}</SelectItem>
                {folders.map((folder) => (
                  <SelectItem key={folder.id} value={folder.id}>
                    {folder.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {td('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              data-testid="move-folder-submit-btn"
            >
              {submitting ? td('saving') : td('moveSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface DeleteActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: ActivityDto;
  onConfirm: () => Promise<boolean>;
}

export function DeleteActivityDialog({
  open,
  onOpenChange,
  activity,
  onConfirm,
}: DeleteActivityDialogProps) {
  const td = useTranslations('activities.dialogs');
  const [submitting, setSubmitting] = React.useState(false);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    const ok = await onConfirm();
    setSubmitting(false);
    if (ok) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="delete-activity-dialog">
        <DialogHeader>
          <DialogTitle>{td('deleteTitle')}</DialogTitle>
          <DialogDescription>
            {td('deleteDescription', { title: activity.title })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {td('cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={handleConfirm}
            data-testid="delete-activity-confirm-btn"
          >
            {submitting ? td('deleting') : td('deleteConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
