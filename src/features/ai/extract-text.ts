import 'server-only';

import mammoth from 'mammoth';
import { extractText } from 'unpdf';

export const MAX_AI_DOCUMENT_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_EXTRACTED_TEXT_CHARS = 12_000;

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'text/plain',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export type SupportedDocumentKind = 'txt' | 'pdf' | 'docx';

export class DocumentExtractionError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'DocumentExtractionError';
    this.code = code;
    this.status = status;
  }
}

export interface DocumentInput {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface ExtractedDocumentResult {
  kind: SupportedDocumentKind;
  text: string;
  originalLength: number;
  truncated: boolean;
}

function normalizeMimeType(mimeType: string): string {
  return mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
}

function getLowerExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex < 0) {
    return '';
  }
  return fileName.slice(dotIndex).toLowerCase();
}

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 5) {
    return false;
  }
  const header = new TextDecoder('ascii').decode(bytes.subarray(0, 5));
  return header === '%PDF-';
}

function hasZipMagicBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export function resolveSupportedDocumentKind(
  fileName: string,
  mimeType: string
): SupportedDocumentKind {
  const normalizedMime = normalizeMimeType(mimeType);
  const ext = getLowerExtension(fileName);

  if (
    normalizedMime === 'text/plain' ||
    (normalizedMime === '' && ext === '.txt') ||
    (normalizedMime === 'application/octet-stream' && ext === '.txt')
  ) {
    if (ext && ext !== '.txt') {
      throw new DocumentExtractionError(
        'UNSUPPORTED_FILE_TYPE',
        'File extension does not match text/plain MIME type.',
        400
      );
    }
    return 'txt';
  }

  if (
    normalizedMime === 'application/pdf' ||
    (normalizedMime === '' && ext === '.pdf') ||
    (normalizedMime === 'application/octet-stream' && ext === '.pdf')
  ) {
    if (ext && ext !== '.pdf') {
      throw new DocumentExtractionError(
        'UNSUPPORTED_FILE_TYPE',
        'File extension does not match PDF MIME type.',
        400
      );
    }
    return 'pdf';
  }

  if (
    normalizedMime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    (normalizedMime === '' && ext === '.docx') ||
    (normalizedMime === 'application/octet-stream' && ext === '.docx')
  ) {
    if (ext && ext !== '.docx') {
      throw new DocumentExtractionError(
        'UNSUPPORTED_FILE_TYPE',
        'File extension does not match DOCX MIME type.',
        400
      );
    }
    return 'docx';
  }

  throw new DocumentExtractionError(
    'UNSUPPORTED_FILE_TYPE',
    'Only TXT, PDF, and DOCX files are supported.',
    400
  );
}

/**
 * Strips ASCII control characters (preserving tabs and newlines), normalizes
 * line endings, neutralizes prompt-delimiter breakout tags, and bounds length.
 */
export function sanitizeExtractedText(raw: string): {
  text: string;
  originalLength: number;
  truncated: boolean;
} {
  // Remove C0 control chars except \t (0x09), \n (0x0A), \r (0x0D), plus DEL/C1 controls
  const withoutControls = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/<\/?document_data/gi, (match) =>
      match.startsWith('</') ? '[/document_data' : '[document_data'
    )
    .trim();

  const originalLength = withoutControls.length;
  if (originalLength <= MAX_EXTRACTED_TEXT_CHARS) {
    return {
      text: withoutControls,
      originalLength,
      truncated: false,
    };
  }

  return {
    text: withoutControls.slice(0, MAX_EXTRACTED_TEXT_CHARS).trimEnd(),
    originalLength,
    truncated: true,
  };
}

export async function extractDocumentText(
  input: DocumentInput
): Promise<ExtractedDocumentResult> {
  if (input.bytes.byteLength === 0) {
    throw new DocumentExtractionError(
      'EMPTY_DOCUMENT',
      'Uploaded document is empty.',
      400
    );
  }

  if (input.bytes.byteLength > MAX_AI_DOCUMENT_BYTES) {
    throw new DocumentExtractionError(
      'FILE_TOO_LARGE',
      'Document exceeds the maximum allowed size of 4 MB.',
      413
    );
  }

  const kind = resolveSupportedDocumentKind(input.fileName, input.mimeType);

  let rawText = '';
  try {
    if (kind === 'txt') {
      rawText = new TextDecoder('utf-8', { fatal: false }).decode(input.bytes);
    } else if (kind === 'pdf') {
      if (!hasPdfMagicBytes(input.bytes)) {
        throw new DocumentExtractionError(
          'INVALID_PDF',
          'File content does not appear to be a valid PDF document.',
          400
        );
      }
      const result = await extractText(new Uint8Array(input.bytes), {
        mergePages: true,
      });
      rawText = typeof result.text === 'string' ? result.text : '';
    } else {
      if (!hasZipMagicBytes(input.bytes)) {
        throw new DocumentExtractionError(
          'INVALID_DOCX',
          'File content does not appear to be a valid DOCX document.',
          400
        );
      }
      const result = await mammoth.extractRawText({
        buffer: Buffer.from(input.bytes),
      });
      rawText = result.value ?? '';
    }
  } catch (err) {
    if (err instanceof DocumentExtractionError) {
      throw err;
    }
    throw new DocumentExtractionError(
      'EXTRACTION_FAILED',
      'Could not extract readable text from the uploaded document.',
      422
    );
  }

  const sanitized = sanitizeExtractedText(rawText);
  if (sanitized.text.length === 0) {
    throw new DocumentExtractionError(
      'EMPTY_DOCUMENT',
      'No readable text could be extracted from the uploaded document.',
      422
    );
  }

  return {
    kind,
    text: sanitized.text,
    originalLength: sanitized.originalLength,
    truncated: sanitized.truncated,
  };
}
