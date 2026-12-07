import * as React from 'react';
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import enActivities from '../../../../messages/en/activities.json';
import enCommon from '../../../../messages/en/common.json';
import enPlayer from '../../../../messages/en/player.json';
import viActivities from '../../../../messages/vi/activities.json';
import viCommon from '../../../../messages/vi/common.json';
import viPlayer from '../../../../messages/vi/player.json';

const mockRouterPush = vi.hoisted(() => vi.fn());
const mockCreateSupabaseServerClient = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: mockCreateSupabaseServerClient,
}));

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/myactivities',
}));

import {
  GET as getFoldersRoute,
  POST as postFolderRoute,
} from '@/app/api/v1/folders/route';
import {
  DELETE as deleteFolderRoute,
  PATCH as patchFolderRoute,
} from '@/app/api/v1/folders/[id]/route';
import type { FolderDto } from '@/features/activities/folder-service';
import type { ActivityDto, TagDto } from '@/features/activities/service';
import {
  SAMPLE_ACTIVITIES,
  SAMPLE_TAGS,
  SAMPLE_TEACHER_IDS,
} from '@/features/templates/sample-activities';
import { MakePublicDialog } from '../MakePublicDialog';
import { MyActivitiesClient } from '../MyActivitiesClient';

const OWNER_ID = SAMPLE_TEACHER_IDS.basic;
const OTHER_USER_ID = SAMPLE_TEACHER_IDS.standard;
const FOLDER_ID_1 = '11111111-1111-4111-8111-111111111111';
const FOLDER_ID_2 = '22222222-2222-4222-8222-222222222222';

const TAGS_DTO: TagDto[] = SAMPLE_TAGS.map((tag) => ({
  id: tag.id,
  slug: tag.slug,
  category: tag.category,
  labelVi: tag.labelVi,
  labelEn: tag.labelEn,
  sortOrder: tag.sortOrder,
}));

function makeActivityDto(
  overrides: Partial<ActivityDto> & { id: string; title: string }
): ActivityDto {
  const sample = SAMPLE_ACTIVITIES[0]!;
  return {
    id: overrides.id,
    ownerId: overrides.ownerId ?? OWNER_ID,
    folderId: overrides.folderId ?? null,
    forkedFromId: overrides.forkedFromId ?? null,
    title: overrides.title,
    slug: overrides.slug ?? overrides.title.toLowerCase().replace(/\s+/g, '-'),
    instruction: overrides.instruction ?? '',
    schemaType: sample.schemaType,
    content: sample.content,
    defaultTemplateKey: overrides.defaultTemplateKey ?? sample.defaultTemplateKey,
    defaultVisualStyleKey: sample.defaultVisualStyleKey,
    fontKey: sample.fontKey,
    settings: sample.settings,
    visibility: overrides.visibility ?? 'private',
    locale: 'en',
    likeCount: overrides.likeCount ?? 0,
    playCount: overrides.playCount ?? 4,
    tags: overrides.tags ?? [],
    author: overrides.author ?? {
      id: OWNER_ID,
      displayName: 'Ms. Lan (Basic)',
      avatarUrl: null,
      isVerifiedCreator: false,
      createdAt: '2026-11-01T08:00:00.000Z',
    },
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
  };
}

function makeFolderDto(
  overrides: Partial<FolderDto> & { id: string; name: string }
): FolderDto {
  return {
    id: overrides.id,
    ownerId: overrides.ownerId ?? OWNER_ID,
    name: overrides.name,
    parentId: overrides.parentId ?? null,
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
  };
}

function renderWithIntl(ui: React.ReactElement, locale: 'en' | 'vi' = 'en') {
  const messages = {
    common: locale === 'vi' ? viCommon : enCommon,
    player: locale === 'vi' ? viPlayer : enPlayer,
    activities: locale === 'vi' ? viActivities : enActivities,
  };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  );
}

function openDropdownMenu(trigger: HTMLElement) {
  fireEvent.pointerDown(trigger, {
    button: 0,
    ctrlKey: false,
    pointerType: 'mouse',
  });
  fireEvent.click(trigger);
}

interface MockFolderRow {
  id: string;
  owner_id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

function buildMockSupabaseForFolders(options: {
  authUserId: string | null;
  initialFolders?: MockFolderRow[];
}) {
  const store: MockFolderRow[] = [...(options.initialFolders ?? [])];

  return {
    store,
    client: {
      auth: {
        getUser: vi.fn(async () => ({
          data: {
            user: options.authUserId ? { id: options.authUserId } : null,
          },
        })),
      },
      from: vi.fn((table: string) => {
        if (table !== 'folders') {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          select: vi.fn(() => ({
            eq: vi.fn((col: string, val: string) => ({
              order: vi.fn(async () => ({
                data: store
                  .filter((r) => (col === 'owner_id' ? r.owner_id === val : r.id === val))
                  .sort((a, b) => a.name.localeCompare(b.name)),
                error: null,
              })),
              maybeSingle: vi.fn(async () => ({
                data: store.find((r) => r.id === val) ?? null,
                error: null,
              })),
            })),
          })),
          insert: vi.fn(
            (payload: { owner_id: string; name: string; parent_id?: string | null }) => ({
              select: vi.fn(() => ({
                single: vi.fn(async () => {
                  const now = '2026-12-01T00:00:00.000Z';
                  const created: MockFolderRow = {
                    id: FOLDER_ID_2,
                    owner_id: payload.owner_id,
                    name: payload.name,
                    parent_id: payload.parent_id ?? null,
                    created_at: now,
                    updated_at: now,
                  };
                  store.push(created);
                  return { data: created, error: null };
                }),
              })),
            })
          ),
          update: vi.fn((patch: { name?: string; parent_id?: string | null }) => ({
            eq: vi.fn((_col1: string, idVal: string) => ({
              eq: vi.fn((_col2: string, ownerVal: string) => ({
                select: vi.fn(() => ({
                  single: vi.fn(async () => {
                    const idx = store.findIndex(
                      (r) => r.id === idVal && r.owner_id === ownerVal
                    );
                    if (idx === -1) {
                      return { data: null, error: { code: 'PGRST116' } };
                    }
                    const current = store[idx]!;
                    const updated: MockFolderRow = {
                      ...current,
                      name: patch.name ?? current.name,
                      parent_id:
                        patch.parent_id !== undefined
                          ? patch.parent_id
                          : current.parent_id,
                    };
                    store[idx] = updated;
                    return { data: updated, error: null };
                  }),
                })),
              })),
            })),
          })),
          delete: vi.fn(() => ({
            eq: vi.fn((_col1: string, idVal: string) => ({
              eq: vi.fn(async (_col2: string, ownerVal: string) => {
                const idx = store.findIndex(
                  (r) => r.id === idVal && r.owner_id === ownerVal
                );
                if (idx !== -1) {
                  store.splice(idx, 1);
                }
                return { error: null };
              }),
            })),
          })),
        };
      }),
    },
  };
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  mockRouterPush.mockReset();
  mockCreateSupabaseServerClient.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Folder APIs (/api/v1/folders & /api/v1/folders/[id])', () => {
  it('returns 503 Problem Details when Supabase is unconfigured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const res = await getFoldersRoute();
    expect(res.status).toBe(503);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('SUPABASE_UNCONFIGURED');
  });

  it('requires authentication (401 Problem Details) on GET/POST/PATCH/DELETE', async () => {
    const mock = buildMockSupabaseForFolders({ authUserId: null });
    mockCreateSupabaseServerClient.mockResolvedValue(mock.client);

    const getRes = await getFoldersRoute();
    expect(getRes.status).toBe(401);
    expect(getRes.headers.get('content-type')).toContain('application/problem+json');

    const postRes = await postFolderRoute(
      new Request('https://lessonplay.app/api/v1/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Grade 5' }),
      })
    );
    expect(postRes.status).toBe(401);

    const patchRes = await patchFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Renamed' }),
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(patchRes.status).toBe(401);

    const deleteRes = await deleteFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(deleteRes.status).toBe(401);
  });

  it('validates folder name (1-80 chars) and UUIDs with Zod (400 VALIDATION_ERROR)', async () => {
    const mock = buildMockSupabaseForFolders({ authUserId: OWNER_ID });
    mockCreateSupabaseServerClient.mockResolvedValue(mock.client);

    const emptyRes = await postFolderRoute(
      new Request('https://lessonplay.app/api/v1/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '   ' }),
      })
    );
    expect(emptyRes.status).toBe(400);
    expect(((await emptyRes.json()) as { code: string }).code).toBe(
      'VALIDATION_ERROR'
    );

    const longRes = await postFolderRoute(
      new Request('https://lessonplay.app/api/v1/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'a'.repeat(81) }),
      })
    );
    expect(longRes.status).toBe(400);
    expect(((await longRes.json()) as { code: string }).code).toBe(
      'VALIDATION_ERROR'
    );

    const invalidIdRes = await patchFolderRoute(
      new Request('https://lessonplay.app/api/v1/folders/not-a-uuid', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Valid Name' }),
      }),
      { params: Promise.resolve({ id: 'not-a-uuid' }) }
    );
    expect(invalidIdRes.status).toBe(400);
    expect(((await invalidIdRes.json()) as { code: string }).code).toBe(
      'VALIDATION_ERROR'
    );
  });

  it('supports owner-only CRUD and blocks non-owner rename/delete with 403 FORBIDDEN', async () => {
    const initialFolder: MockFolderRow = {
      id: FOLDER_ID_1,
      owner_id: OWNER_ID,
      name: 'Grade 4 English',
      parent_id: null,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    };
    const mock = buildMockSupabaseForFolders({
      authUserId: OWNER_ID,
      initialFolders: [initialFolder],
    });
    mockCreateSupabaseServerClient.mockResolvedValue(mock.client);

    // Owner list
    const listRes = await getFoldersRoute();
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { folders: FolderDto[] };
    expect(listBody.folders).toHaveLength(1);
    expect(listBody.folders[0]?.name).toBe('Grade 4 English');

    // Owner create
    const createRes = await postFolderRoute(
      new Request('https://lessonplay.app/api/v1/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Math Unit 2' }),
      })
    );
    expect(createRes.status).toBe(201);
    const createBody = (await createRes.json()) as { folder: FolderDto };
    expect(createBody.folder.name).toBe('Math Unit 2');

    // Owner rename
    const renameRes = await patchFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Grade 4 ESL Updated' }),
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(renameRes.status).toBe(200);
    const renameBody = (await renameRes.json()) as { folder: FolderDto };
    expect(renameBody.folder.name).toBe('Grade 4 ESL Updated');

    // Non-owner blocked with 403 FORBIDDEN
    const otherMock = buildMockSupabaseForFolders({
      authUserId: OTHER_USER_ID,
      initialFolders: [initialFolder],
    });
    mockCreateSupabaseServerClient.mockResolvedValue(otherMock.client);

    const forbiddenPatch = await patchFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hijacked' }),
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(forbiddenPatch.status).toBe(403);
    expect(((await forbiddenPatch.json()) as { code: string }).code).toBe(
      'FORBIDDEN'
    );

    const forbiddenDelete = await deleteFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(forbiddenDelete.status).toBe(403);

    // Owner delete
    mockCreateSupabaseServerClient.mockResolvedValue(mock.client);
    const deleteRes = await deleteFolderRoute(
      new Request(`https://lessonplay.app/api/v1/folders/${FOLDER_ID_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: FOLDER_ID_1 }) }
    );
    expect(deleteRes.status).toBe(204);
  });
});

describe('MakePublicDialog', () => {
  it('requires at least 1 tag from Age/Subject/Topic before publishing Public, and supports reverting to Private', async () => {
    const privateActivity = makeActivityDto({
      id: '30000000-0000-4000-8000-000000000101',
      title: 'Fractions Practice',
      visibility: 'private',
      tags: [],
    });
    const updatedPublicActivity = {
      ...privateActivity,
      visibility: 'public' as const,
      tags: [TAGS_DTO[0]!],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ activity: updatedPublicActivity }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const onUpdated = vi.fn();
    const onOpenChange = vi.fn();

    renderWithIntl(
      <MakePublicDialog
        open
        onOpenChange={onOpenChange}
        activity={privateActivity}
        tags={TAGS_DTO}
        onUpdated={onUpdated}
      />
    );

    // Attempting to Make Public with 0 tags shows validation error and does NOT call fetch
    fireEvent.click(screen.getByTestId('make-public-submit-btn'));
    expect(screen.getByTestId('make-public-error')).toHaveTextContent(
      enActivities.makePublic.tagsRequiredError
    );
    expect(fetchMock).not.toHaveBeenCalled();

    // Select 1 tag and publish
    const firstTag = TAGS_DTO[0]!;
    fireEvent.click(screen.getByTestId(`make-public-tag-${firstTag.slug}`));
    fireEvent.click(screen.getByTestId('make-public-submit-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/v1/activities/${privateActivity.id}`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({
            visibility: 'public',
            tagIds: [firstTag.id],
          }),
        })
      );
    });
    expect(onUpdated).toHaveBeenCalledWith(updatedPublicActivity);

    // Now test reverting Public -> Private
    cleanup();
    const revertedPrivate = { ...updatedPublicActivity, visibility: 'private' as const };
    const revertFetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ activity: revertedPrivate }),
    });
    vi.stubGlobal('fetch', revertFetchMock);

    renderWithIntl(
      <MakePublicDialog
        open
        onOpenChange={onOpenChange}
        activity={updatedPublicActivity}
        tags={TAGS_DTO}
        onUpdated={onUpdated}
      />
    );

    fireEvent.click(screen.getByTestId('make-private-submit-btn'));
    await waitFor(() => {
      expect(revertFetchMock).toHaveBeenCalledWith(
        `/api/v1/activities/${privateActivity.id}`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ visibility: 'private' }),
        })
      );
    });
    expect(onUpdated).toHaveBeenCalledWith(revertedPrivate);
  });
});

describe('MyActivitiesClient', () => {
  const ownedPrivate = makeActivityDto({
    id: '30000000-0000-4000-8000-000000000201',
    title: 'Private Phonics Warmup',
    visibility: 'private',
    folderId: FOLDER_ID_1,
  });
  const ownedPublic = makeActivityDto({
    id: '30000000-0000-4000-8000-000000000202',
    title: 'Public Geometry Quiz',
    visibility: 'public',
    folderId: null,
    tags: [TAGS_DTO[0]!],
  });
  const savedNonOwner = makeActivityDto({
    id: '30000000-0000-4000-8000-000000000203',
    title: 'Saved Solar System Deck',
    ownerId: OTHER_USER_ID,
    visibility: 'public',
    author: {
      id: OTHER_USER_ID,
      displayName: 'Mr. Minh (Standard)',
      avatarUrl: null,
      isVerifiedCreator: true,
      createdAt: '2026-11-01T08:00:00.000Z',
    },
  });
  const folders = [makeFolderDto({ id: FOLDER_ID_1, name: 'Grade 4 English' })];

  it('omits Basic quota bar and filters All / Private / Public / Saved + search', () => {
    renderWithIntl(
      <MyActivitiesClient
        initialOwnedActivities={[ownedPrivate, ownedPublic]}
        initialSavedActivities={[savedNonOwner]}
        initialFolders={folders}
        tags={TAGS_DTO}
        planTier="basic"
        viewerUserId={OWNER_ID}
        appOrigin="https://lessonplay.app"
      />
    );

    // No quota bar or Upgrade CTA shown
    expect(screen.queryByTestId('basic-quota-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('quota-upgrade-btn')).not.toBeInTheDocument();

    // All tab shows both owned activities, not saved non-owner
    expect(
      screen.getByTestId(`my-activity-card-${ownedPrivate.id}`)
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`my-activity-card-${ownedPublic.id}`)
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(`my-activity-card-${savedNonOwner.id}`)
    ).not.toBeInTheDocument();

    // Private tab
    fireEvent.click(screen.getByTestId('filter-tab-private'));
    expect(
      screen.getByTestId(`my-activity-card-${ownedPrivate.id}`)
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(`my-activity-card-${ownedPublic.id}`)
    ).not.toBeInTheDocument();

    // Public tab
    fireEvent.click(screen.getByTestId('filter-tab-public'));
    expect(
      screen.queryByTestId(`my-activity-card-${ownedPrivate.id}`)
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId(`my-activity-card-${ownedPublic.id}`)
    ).toBeInTheDocument();

    // Saved tab
    fireEvent.click(screen.getByTestId('filter-tab-saved'));
    expect(
      screen.getByTestId(`my-activity-card-${savedNonOwner.id}`)
    ).toBeInTheDocument();

    // All tab + search
    fireEvent.click(screen.getByTestId('filter-tab-all'));
    fireEvent.change(screen.getByTestId('myactivities-search-input'), {
      target: { value: 'Geometry' },
    });
    expect(
      screen.queryByTestId(`my-activity-card-${ownedPrivate.id}`)
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId(`my-activity-card-${ownedPublic.id}`)
    ).toBeInTheDocument();
  });

  it('duplicates activities via POST /fork without any quota limit', async () => {
    const forkedDto = makeActivityDto({
      id: '30000000-0000-4000-8000-000000000299',
      title: 'Private Phonics Warmup (Copy)',
      visibility: 'private',
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/fork')) {
        return {
          ok: true,
          status: 201,
          json: async () => ({ id: forkedDto.id, slug: forkedDto.slug }),
        };
      }
      if (url.includes(`/api/v1/activities/${forkedDto.id}`)) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ activity: forkedDto }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <MyActivitiesClient
        initialOwnedActivities={[ownedPrivate, ownedPublic]}
        initialSavedActivities={[]}
        initialFolders={folders}
        tags={TAGS_DTO}
        planTier="basic"
        viewerUserId={OWNER_ID}
        appOrigin="https://lessonplay.app"
      />
    );

    // Trigger Duplicate on first card
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-duplicate-${ownedPrivate.id}`)
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(
        screen.getByTestId(`my-activity-card-${forkedDto.id}`)
      ).toBeInTheDocument();
    });
  });

  it('renames, moves to folder, opens Set Assignment & Embed modals, and forks saved non-owner activity on Edit content', async () => {
    const renamedDto = makeActivityDto({
      id: ownedPrivate.id,
      title: 'Renamed Phonics Activity',
      visibility: 'private',
      folderId: FOLDER_ID_1,
    });
    const movedDto = makeActivityDto({
      id: ownedPrivate.id,
      title: 'Renamed Phonics Activity',
      visibility: 'private',
      folderId: null,
    });
    const forkedSavedId = '30000000-0000-4000-8000-000000000333';
    const forkedSavedDto = makeActivityDto({
      id: forkedSavedId,
      title: `${savedNonOwner.title} (Copy)`,
      visibility: 'private',
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === `/api/v1/activities/${ownedPrivate.id}` && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body ?? '{}')) as {
          title?: string;
          folderId?: string | null;
        };
        return {
          ok: true,
          status: 200,
          json: async () => ({
            activity: body.title !== undefined ? renamedDto : movedDto,
          }),
        };
      }
      if (url === `/api/v1/activities/${savedNonOwner.id}/fork`) {
        return {
          ok: true,
          status: 201,
          json: async () => ({ id: forkedSavedId, slug: 'saved-copy' }),
        };
      }
      if (url === `/api/v1/activities/${forkedSavedId}`) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ activity: forkedSavedDto }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <MyActivitiesClient
        initialOwnedActivities={[ownedPrivate]}
        initialSavedActivities={[savedNonOwner]}
        initialFolders={folders}
        tags={TAGS_DTO}
        planTier="standard"
        viewerUserId={OWNER_ID}
        appOrigin="https://lessonplay.app"
      />
    );

    // Rename
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-rename-${ownedPrivate.id}`)
    );
    fireEvent.change(screen.getByTestId('rename-activity-input'), {
      target: { value: 'Renamed Phonics Activity' },
    });
    fireEvent.click(screen.getByTestId('rename-activity-submit-btn'));

    await waitFor(() => {
      expect(
        screen.getByTestId(`my-activity-card-${ownedPrivate.id}`)
      ).toHaveTextContent('Renamed Phonics Activity');
    });

    // Move to folder (to Unfiled)
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-move-${ownedPrivate.id}`)
    );
    expect(screen.getByTestId('move-to-folder-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('move-folder-submit-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/v1/activities/${ownedPrivate.id}`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ folderId: FOLDER_ID_1 }),
        })
      );
    });

    // Set Assignment modal opens
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-assign-${ownedPrivate.id}`)
    );
    expect(screen.getByTestId('set-assignment-modal')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    // Embed modal opens
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-embed-${ownedPrivate.id}`)
    );
    expect(
      screen.getByTestId(`embed-modal-${ownedPrivate.id}`)
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    // Saved tab -> Edit content forks non-owner activity and navigates to /create?edit=[newId]
    fireEvent.click(screen.getByTestId('filter-tab-saved'));
    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${savedNonOwner.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-edit-${savedNonOwner.id}`)
    );

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith(
        `/create?edit=${forkedSavedId}`
      );
    });
  });

  it('requires confirmation before deleting an activity via DELETE /api/v1/activities/[id]', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: async () => ({}),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <MyActivitiesClient
        initialOwnedActivities={[ownedPrivate, ownedPublic]}
        initialSavedActivities={[]}
        initialFolders={folders}
        tags={TAGS_DTO}
        planTier="standard"
        viewerUserId={OWNER_ID}
        appOrigin="https://lessonplay.app"
      />
    );

    openDropdownMenu(
      screen.getByTestId(`activity-menu-trigger-${ownedPrivate.id}`)
    );
    fireEvent.click(
      screen.getByTestId(`activity-action-delete-${ownedPrivate.id}`)
    );

    expect(screen.getByTestId('delete-activity-dialog')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('delete-activity-confirm-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/v1/activities/${ownedPrivate.id}`,
        expect.objectContaining({ method: 'DELETE' })
      );
    });

    await waitFor(() => {
      expect(
        screen.queryByTestId(`my-activity-card-${ownedPrivate.id}`)
      ).not.toBeInTheDocument();
    });
  });

  it('creates a folder via UI dialog and filters activities by folder', async () => {
    const newFolder = makeFolderDto({
      id: FOLDER_ID_2,
      name: 'Science Grade 5',
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ folder: newFolder }),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <MyActivitiesClient
        initialOwnedActivities={[ownedPrivate, ownedPublic]}
        initialSavedActivities={[]}
        initialFolders={folders}
        tags={TAGS_DTO}
        planTier="standard"
        viewerUserId={OWNER_ID}
        appOrigin="https://lessonplay.app"
      />
    );

    // Filter by existing folder
    fireEvent.click(screen.getByTestId(`folder-item-${FOLDER_ID_1}`));
    expect(
      screen.getByTestId(`my-activity-card-${ownedPrivate.id}`)
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(`my-activity-card-${ownedPublic.id}`)
    ).not.toBeInTheDocument();

    // Reset to All Folders
    fireEvent.click(screen.getByTestId('folder-item-all'));
    expect(
      screen.getByTestId(`my-activity-card-${ownedPublic.id}`)
    ).toBeInTheDocument();

    // Create new folder via toolbar button
    fireEvent.click(screen.getByTestId('new-folder-btn'));
    fireEvent.change(screen.getByTestId('folder-name-input'), {
      target: { value: 'Science Grade 5' },
    });
    fireEvent.click(screen.getByTestId('folder-form-submit-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/v1/folders',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'Science Grade 5' }),
        })
      );
    });
    expect(screen.getByTestId(`folder-item-${FOLDER_ID_2}`)).toHaveTextContent(
      'Science Grade 5'
    );
  });
});
