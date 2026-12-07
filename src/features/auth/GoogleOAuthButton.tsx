'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';

interface GoogleOAuthButtonProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

export function GoogleOAuthButton({
  label,
  disabled = false,
  onClick,
}: GoogleOAuthButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="touch"
      disabled={disabled}
      onClick={onClick}
      className="w-full justify-center gap-2.5 border-[var(--color-border-control)] bg-[var(--color-surface-card)] font-semibold text-[var(--color-text-primary)]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27v-3.1H1.28A12 12 0 0 0 0 12c0 1.93.46 3.76 1.28 5.37l4-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
        />
      </svg>
      <span>{label}</span>
    </Button>
  );
}
