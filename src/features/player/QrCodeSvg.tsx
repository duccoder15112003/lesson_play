'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { cn } from '@/lib/utils';

export interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export function QrCodeSvg({
  value,
  size = 148,
  label = 'QR code',
  className,
}: QrCodeSvgProps) {
  const pathData = React.useMemo(() => {
    const safeValue = value.trim().length > 0 ? value : 'https://lessonplay.app';
    const qr = QRCode.create(safeValue, { errorCorrectionLevel: 'M' });
    const moduleCount = qr.modules.size;
    const parts: string[] = [];

    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        const isDark = qr.modules.get(row, col) !== 0;
        if (isDark) {
          parts.push(`M${col},${row}h1v1h-1z`);
        }
      }
    }

    return {
      viewBoxSize: moduleCount + 4,
      path: parts.join(''),
    };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${pathData.viewBoxSize} ${pathData.viewBoxSize}`}
      shapeRendering="crispEdges"
      className={cn(
        'rounded-[6px] border border-[var(--color-border-subtle)] bg-white p-1.5',
        className
      )}
    >
      <rect
        x={0}
        y={0}
        width={pathData.viewBoxSize}
        height={pathData.viewBoxSize}
        fill="#FFFFFF"
      />
      <g transform="translate(2, 2)">
        <path d={pathData.path} fill="#0F172A" />
      </g>
    </svg>
  );
}