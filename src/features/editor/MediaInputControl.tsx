'use client';

import * as React from 'react';
import { ImagePlus, Music, Trash2, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SafeMediaUrlSchema } from '@/features/templates/schemas';

export interface MediaInputControlProps {
  idPrefix: string;
  imageUrl?: string | null;
  audioUrl?: string | null;
  allowAudio?: boolean;
  onChangeImageUrl: (nextUrl: string | null) => void;
  onChangeAudioUrl?: (nextUrl: string | null) => void;
}

const MAX_MEDIA_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';
const ALLOWED_AUDIO_ACCEPT = 'audio/mpeg,audio/wav,audio/ogg';

export function MediaInputControl({
  idPrefix,
  imageUrl,
  audioUrl,
  allowAudio = true,
  onChangeImageUrl,
  onChangeAudioUrl,
}: MediaInputControlProps) {
  const t = useTranslations('editor.editor.media');
  const [expanded, setExpanded] = React.useState(
    Boolean(imageUrl || audioUrl)
  );
  const [urlError, setUrlError] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = React.useState<'image' | 'audio' | null>(null);
  const [draftImageOverride, setDraftImageOverride] = React.useState<string | null>(null);
  const [draftAudioOverride, setDraftAudioOverride] = React.useState<string | null>(null);

  const draftImageUrl = draftImageOverride ?? imageUrl ?? '';
  const draftAudioUrl = draftAudioOverride ?? audioUrl ?? '';

  const handleUrlCommit = (
    kind: 'image' | 'audio',
    rawValue: string
  ) => {
    const trimmed = rawValue.trim();
    if (trimmed.length === 0) {
      setUrlError(null);
      if (kind === 'image') {
        setDraftImageOverride(null);
        onChangeImageUrl(null);
      } else if (onChangeAudioUrl) {
        setDraftAudioOverride(null);
        onChangeAudioUrl(null);
      }
      return;
    }

    const parsed = SafeMediaUrlSchema.safeParse(trimmed);
    if (!parsed.success) {
      setUrlError(t('invalidUrl'));
      return;
    }

    setUrlError(null);
    if (kind === 'image') {
      setDraftImageOverride(null);
      onChangeImageUrl(parsed.data);
    } else if (onChangeAudioUrl) {
      setDraftAudioOverride(null);
      onChangeAudioUrl(parsed.data);
    }
  };

  const handleFileUpload = async (
    kind: 'image' | 'audio',
    file: File | undefined
  ) => {
    if (!file) {
      return;
    }
    setUploadError(null);
    setUrlError(null);

    if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
      setUploadError(t('uploadError'));
      return;
    }

    setUploadingKind(kind);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        setUploadError(t('uploadError'));
        return;
      }

      const data = (await res.json()) as { url?: string };
      if (!data.url) {
        setUploadError(t('uploadError'));
        return;
      }

      if (kind === 'image') {
        setDraftImageOverride(null);
        onChangeImageUrl(data.url);
      } else if (onChangeAudioUrl) {
        setDraftAudioOverride(null);
        onChangeAudioUrl(data.url);
      }
    } catch {
      setUploadError(t('uploadError'));
    } finally {
      setUploadingKind(null);
    }
  };

  if (!expanded) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-[44px] gap-1.5"
        onClick={() => setExpanded(true)}
      >
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
        <span>{t('attachMedia')}</span>
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Image URL + Upload */}
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-img-url`} className="text-xs font-semibold">
            {t('imageUrlLabel')}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={`${idPrefix}-img-url`}
              type="url"
              value={draftImageUrl}
              onChange={(e) => setDraftImageOverride(e.target.value)}
              onBlur={() => handleUrlCommit('image', draftImageUrl)}
              placeholder={t('urlPlaceholder')}
              className="h-11 bg-[var(--color-surface-card)]"
            />
            {imageUrl && (
              <Button
                type="button"
                variant="outline"
                size="icon-touch"
                aria-label={t('removeImage')}
                onClick={() => {
                  setDraftImageOverride(null);
                  onChangeImageUrl(null);
                }}
              >
                <Trash2 className="h-4 w-4 text-[var(--color-feedback-wrong)]" aria-hidden="true" />
              </Button>
            )}
          </div>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-card)] px-3 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {uploadingKind === 'image' ? t('uploading') : t('uploadImage')}
            </span>
            <input
              type="file"
              accept={ALLOWED_IMAGE_ACCEPT}
              className="sr-only"
              disabled={uploadingKind !== null}
              onChange={(e) => {
                void handleFileUpload('image', e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {imageUrl && (
            <div className="mt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt=""
                className="h-14 w-20 rounded border border-[var(--color-border-subtle)] object-cover"
              />
            </div>
          )}
        </div>

        {/* Audio URL + Upload */}
        {allowAudio && onChangeAudioUrl && (
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-audio-url`} className="text-xs font-semibold">
              {t('audioUrlLabel')}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id={`${idPrefix}-audio-url`}
                type="url"
                value={draftAudioUrl}
                onChange={(e) => setDraftAudioOverride(e.target.value)}
                onBlur={() => handleUrlCommit('audio', draftAudioUrl)}
                placeholder={t('urlPlaceholder')}
                className="h-11 bg-[var(--color-surface-card)]"
              />
              {audioUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-touch"
                  aria-label={t('removeAudio')}
                  onClick={() => {
                    setDraftAudioOverride(null);
                    onChangeAudioUrl(null);
                  }}
                >
                  <Trash2 className="h-4 w-4 text-[var(--color-feedback-wrong)]" aria-hidden="true" />
                </Button>
              )}
            </div>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-card)] px-3 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]">
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {uploadingKind === 'audio' ? t('uploading') : t('uploadAudio')}
              </span>
              <input
                type="file"
                accept={ALLOWED_AUDIO_ACCEPT}
                className="sr-only"
                disabled={uploadingKind !== null}
                onChange={(e) => {
                  void handleFileUpload('audio', e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {audioUrl && (
              <audio controls src={audioUrl} className="mt-1 h-8 w-full" />
            )}
          </div>
        )}
      </div>

      {urlError && (
        <p role="alert" className="text-xs font-medium text-[var(--color-feedback-wrong)]">
          {urlError}
        </p>
      )}
      {uploadError && (
        <p role="alert" className="text-xs font-medium text-[var(--color-feedback-wrong)]">
          {uploadError}
        </p>
      )}
    </div>
  );
}
