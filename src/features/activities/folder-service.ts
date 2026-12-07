import 'server-only';

import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import type { CreateProblemDetailsOptions } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';

export const FOLDER_NAME_MIN_LENGTH = 1;
export const FOLDER_NAME_MAX_LENGTH = 80;

export const CreateFolderInputSchema = z.object({
  name: z.string().trim().min(FOLDER_NAME_MIN_LENGTH).max(FOLDER_NAME_MAX_LENGTH),
  parentId: z.string().uuid().nullable().optional(),
});

export type CreateFolderInput = z.infer<typeof CreateFolderInputSchema>;

export const RenameFolderInputSchema = z.object({
  name: z.string().trim().min(FOLDER_NAME_MIN_LENGTH).max(FOLDER_NAME_MAX_LENGTH),
  parentId: z.string().uuid().nullable().optional(),
});

export type RenameFolderInput = z.infer<typeof RenameFolderInputSchema>;

const UuidSchema = z.string().uuid();

export interface FolderDto {
  id: string;
  ownerId: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export class FolderServiceError extends Error {
  public readonly problem: CreateProblemDetailsOptions;

  constructor(problem: CreateProblemDetailsOptions) {
    super(problem.detail);
    this.name = 'FolderServiceError';
    this.problem = problem;
  }
}

type FolderRow = Database['public']['Tables']['folders']['Row'];

function serviceUnavailableError(): FolderServiceError {
  return new FolderServiceError({
    slug: 'service-unavailable',
    title: 'Database service unavailable',
    status: 503,
    detail:
      'Supabase is not configured in this environment. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    code: 'SUPABASE_UNCONFIGURED',
  });
}

function mapFolderRow(row: FolderRow): FolderDto {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    parentId: row.parent_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listFolders(userId: string): Promise<FolderDto[]> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data, error } = await supabase
    .from('folders')
    .select('*')
    .eq('owner_id', userId)
    .order('name', { ascending: true });

  if (error) {
    logger.error('Failed to list folders', { errorCode: error.code });
    throw new FolderServiceError({
      slug: 'folders-fetch-failed',
      title: 'Failed to load folders',
      status: 500,
      detail: 'Could not retrieve your folders.',
      code: 'FOLDERS_FETCH_FAILED',
    });
  }

  return (data ?? []).map(mapFolderRow);
}

export async function createFolder(
  userId: string,
  rawInput: unknown
): Promise<FolderDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const parsed = CreateFolderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new FolderServiceError({
      slug: 'validation-error',
      title: 'Invalid folder payload',
      status: 400,
      detail: 'Folder name must be between 1 and 80 characters.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsed.data;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  if (input.parentId) {
    const { data: parentRow, error: parentErr } = await supabase
      .from('folders')
      .select('id, owner_id')
      .eq('id', input.parentId)
      .maybeSingle();

    if (parentErr) {
      throw new FolderServiceError({
        slug: 'folder-create-failed',
        title: 'Failed to verify parent folder',
        status: 500,
        detail: 'Could not verify the selected parent folder.',
        code: 'FOLDER_CREATE_FAILED',
      });
    }
    if (!parentRow) {
      throw new FolderServiceError({
        slug: 'parent-folder-not-found',
        title: 'Parent folder not found',
        status: 404,
        detail: 'The selected parent folder does not exist.',
        code: 'NOT_FOUND',
      });
    }
    if (parentRow.owner_id !== userId) {
      throw new FolderServiceError({
        slug: 'forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'You cannot place a folder inside another user’s folder.',
        code: 'FORBIDDEN',
      });
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('folders')
    .insert({
      owner_id: userId,
      name: input.name,
      parent_id: input.parentId ?? null,
    })
    .select('*')
    .single();

  if (insertError || !inserted) {
    logger.error('Failed to create folder', {
      errorCode: insertError?.code ?? 'unknown',
    });
    throw new FolderServiceError({
      slug: 'folder-create-failed',
      title: 'Failed to create folder',
      status: 500,
      detail: 'Could not save the new folder.',
      code: 'FOLDER_CREATE_FAILED',
    });
  }

  return mapFolderRow(inserted);
}

export async function renameFolder(
  userId: string,
  folderId: string,
  rawInput: unknown
): Promise<FolderDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  if (!UuidSchema.safeParse(folderId).success) {
    throw new FolderServiceError({
      slug: 'validation-error',
      title: 'Invalid folder identifier',
      status: 400,
      detail: 'Folder ID must be a valid UUID.',
      code: 'VALIDATION_ERROR',
    });
  }

  const parsed = RenameFolderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new FolderServiceError({
      slug: 'validation-error',
      title: 'Invalid folder payload',
      status: 400,
      detail: 'Folder name must be between 1 and 80 characters.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsed.data;

  if (input.parentId === folderId) {
    throw new FolderServiceError({
      slug: 'validation-error',
      title: 'Invalid parent folder',
      status: 400,
      detail: 'A folder cannot be its own parent.',
      code: 'VALIDATION_ERROR',
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchError } = await supabase
    .from('folders')
    .select('*')
    .eq('id', folderId)
    .maybeSingle();

  if (fetchError) {
    throw new FolderServiceError({
      slug: 'folder-fetch-failed',
      title: 'Failed to load folder',
      status: 500,
      detail: 'Could not retrieve folder for update.',
      code: 'FOLDER_FETCH_FAILED',
    });
  }
  if (!existing) {
    throw new FolderServiceError({
      slug: 'not-found',
      title: 'Folder not found',
      status: 404,
      detail: 'The requested folder does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (existing.owner_id !== userId) {
    throw new FolderServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the folder owner can modify this folder.',
      code: 'FORBIDDEN',
    });
  }

  if (input.parentId) {
    const { data: parentRow } = await supabase
      .from('folders')
      .select('id, owner_id')
      .eq('id', input.parentId)
      .maybeSingle();

    if (!parentRow) {
      throw new FolderServiceError({
        slug: 'parent-folder-not-found',
        title: 'Parent folder not found',
        status: 404,
        detail: 'The selected parent folder does not exist.',
        code: 'NOT_FOUND',
      });
    }
    if (parentRow.owner_id !== userId) {
      throw new FolderServiceError({
        slug: 'forbidden',
        title: 'Forbidden',
        status: 403,
        detail: 'You cannot move a folder into another user’s folder.',
        code: 'FORBIDDEN',
      });
    }
  }

  const updatePatch: Database['public']['Tables']['folders']['Update'] = {
    name: input.name,
    ...(input.parentId !== undefined ? { parent_id: input.parentId } : {}),
  };

  const { data: updated, error: updateError } = await supabase
    .from('folders')
    .update(updatePatch)
    .eq('id', folderId)
    .eq('owner_id', userId)
    .select('*')
    .single();

  if (updateError || !updated) {
    logger.error('Failed to update folder', {
      folderId,
      errorCode: updateError?.code ?? 'unknown',
    });
    throw new FolderServiceError({
      slug: 'folder-update-failed',
      title: 'Failed to update folder',
      status: 500,
      detail: 'Could not persist folder changes.',
      code: 'FOLDER_UPDATE_FAILED',
    });
  }

  return mapFolderRow(updated);
}

export async function deleteFolder(
  userId: string,
  folderId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  if (!UuidSchema.safeParse(folderId).success) {
    throw new FolderServiceError({
      slug: 'validation-error',
      title: 'Invalid folder identifier',
      status: 400,
      detail: 'Folder ID must be a valid UUID.',
      code: 'VALIDATION_ERROR',
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchError } = await supabase
    .from('folders')
    .select('id, owner_id')
    .eq('id', folderId)
    .maybeSingle();

  if (fetchError) {
    throw new FolderServiceError({
      slug: 'folder-delete-failed',
      title: 'Failed to delete folder',
      status: 500,
      detail: 'Could not verify folder ownership.',
      code: 'FOLDER_DELETE_FAILED',
    });
  }
  if (!existing) {
    throw new FolderServiceError({
      slug: 'not-found',
      title: 'Folder not found',
      status: 404,
      detail: 'The requested folder does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (existing.owner_id !== userId) {
    throw new FolderServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the folder owner can delete this folder.',
      code: 'FORBIDDEN',
    });
  }

  const { error: deleteError } = await supabase
    .from('folders')
    .delete()
    .eq('id', folderId)
    .eq('owner_id', userId);

  if (deleteError) {
    logger.error('Failed to delete folder', {
      folderId,
      errorCode: deleteError.code,
    });
    throw new FolderServiceError({
      slug: 'folder-delete-failed',
      title: 'Failed to delete folder',
      status: 500,
      detail: 'Could not delete folder.',
      code: 'FOLDER_DELETE_FAILED',
    });
  }
}
