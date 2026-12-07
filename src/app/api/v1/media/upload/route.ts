import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const MAX_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB
const BUCKET_NAME = 'activity-media';

const MIME_TO_EXT: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
};

function matchesMimeSignature(mimeType: string, bytes: Uint8Array): boolean {
  if (bytes.length < 4) {
    return false;
  }
  switch (mimeType) {
    case 'image/png':
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47
      );
    case 'image/jpeg':
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'image/gif':
      return (
        bytes[0] === 0x47 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x38
      );
    case 'image/webp':
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    case 'audio/wav':
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x41 &&
        bytes[10] === 0x56 &&
        bytes[11] === 0x45
      );
    case 'audio/ogg':
      return (
        bytes[0] === 0x4f &&
        bytes[1] === 0x67 &&
        bytes[2] === 0x67 &&
        bytes[3] === 0x53
      );
    case 'audio/mpeg': {
      const hasId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
      const hasFrameSync =
        bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
      return hasId3 || hasFrameSync;
    }
    default:
      return false;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isSupabaseConfigured()) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Storage service unavailable',
      status: 503,
      detail: 'Supabase storage must be configured to upload media.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Storage service unavailable',
      status: 503,
      detail: 'Unable to initialize session client.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return problemResponse({
      slug: 'unauthorized',
      title: 'Authentication required',
      status: 401,
      detail: 'Log in to upload media files.',
      code: 'LOGIN_REQUIRED',
    });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return problemResponse({
      slug: 'invalid-multipart',
      title: 'Invalid upload request',
      status: 400,
      detail: 'Request must be multipart/form-data with a file field.',
      code: 'INVALID_MULTIPART',
    });
  }

  const fileEntry = formData.get('file');
  if (!(fileEntry instanceof File)) {
    return problemResponse({
      slug: 'missing-file',
      title: 'Missing file',
      status: 400,
      detail: 'Attach a file field to upload.',
      code: 'MISSING_FILE',
    });
  }

  const normalizedMime = fileEntry.type.split(';')[0]?.trim().toLowerCase() ?? '';
  const ext = MIME_TO_EXT[normalizedMime];
  if (!ext) {
    return problemResponse({
      slug: 'unsupported-media-type',
      title: 'Unsupported media type',
      status: 400,
      detail:
        'Only PNG, JPEG, WEBP, GIF images and MP3, WAV, OGG audio files are allowed. SVG is not permitted.',
      code: 'UNSUPPORTED_MEDIA_TYPE',
    });
  }

  if (fileEntry.size === 0 || fileEntry.size > MAX_MEDIA_BYTES) {
    return problemResponse({
      slug: 'payload-too-large',
      title: 'File size out of bounds',
      status: fileEntry.size > MAX_MEDIA_BYTES ? 413 : 400,
      detail: 'Uploaded media file must be between 1 byte and 2 MB.',
      code: fileEntry.size > MAX_MEDIA_BYTES ? 'FILE_TOO_LARGE' : 'EMPTY_FILE',
    });
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (!matchesMimeSignature(normalizedMime, bytes)) {
    return problemResponse({
      slug: 'invalid-media-content',
      title: 'Invalid media file signature',
      status: 400,
      detail: 'File contents do not match the declared media type.',
      code: 'INVALID_MEDIA_SIGNATURE',
    });
  }

  const storagePath = `${user.id}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, bytes, {
      contentType: normalizedMime,
      upsert: false,
    });

  if (uploadError) {
    logger.error('Failed to upload activity media', {
      errorMessage: uploadError.message,
    });
    return problemResponse({
      slug: 'upload-failed',
      title: 'Media upload failed',
      status: 500,
      detail: 'Could not upload file to media storage.',
      code: 'UPLOAD_FAILED',
    });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);

  return NextResponse.json(
    {
      url: publicUrl,
      path: storagePath,
      mimeType: normalizedMime,
      size: fileEntry.size,
    },
    { status: 201 }
  );
}
