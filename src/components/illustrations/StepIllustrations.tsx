import * as React from 'react';
import { cn } from '@/lib/utils';

interface IllustrationProps {
  className?: string;
}

export function Step1Illustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-32 w-full max-w-[220px]', className)}
      aria-hidden="true"
    >
      <rect x="10" y="10" width="200" height="120" rx="12" fill="#EFF8FF" stroke="#BAE6FD" strokeWidth="2" />
      {/* 3x2 template cards */}
      <rect x="24" y="24" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="2.5" />
      <circle cx="38" cy="38" r="6" fill="#03ABF2" />
      <rect x="48" y="34" width="20" height="4" rx="2" fill="#1F2937" />
      <rect x="48" y="42" width="14" height="3" rx="1.5" fill="#94A3B8" />
      <path d="M32 54 L68 54" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />

      <rect x="84" y="24" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
      <rect x="92" y="32" width="16" height="10" rx="2" fill="#F59E0B" />
      <rect x="112" y="32" width="16" height="10" rx="2" fill="#22C55E" />
      <rect x="92" y="47" width="36" height="8" rx="2" fill="#E2E8F0" />

      <rect x="144" y="24" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
      <circle cx="170" cy="44" r="13" fill="#7C3AED" fillOpacity="0.18" stroke="#7C3AED" strokeWidth="2" />
      <path d="M170 31 L170 44 L180 50" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />

      <rect x="24" y="74" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
      <rect x="32" y="83" width="36" height="6" rx="2" fill="#BAE6FD" />
      <rect x="32" y="94" width="24" height="6" rx="2" fill="#F43F5E" fillOpacity="0.5" />

      <rect x="84" y="74" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
      <rect x="93" y="84" width="15" height="20" rx="3" fill="#03ABF2" fillOpacity="0.2" stroke="#03ABF2" />
      <rect x="112" y="84" width="15" height="20" rx="3" fill="#22C55E" fillOpacity="0.2" stroke="#22C55E" />

      <rect x="144" y="74" width="52" height="40" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="1.5" />
      <rect x="152" y="85" width="36" height="5" rx="2" fill="#94A3B8" />
      <rect x="152" y="95" width="26" height="5" rx="2" fill="#CBD5E1" />

      {/* Pointer badge */}
      <circle cx="71" cy="59" r="9" fill="#03ABF2" />
      <path d="M67 59 L70 62 L75 56" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Step2Illustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-32 w-full max-w-[220px]', className)}
      aria-hidden="true"
    >
      <rect x="16" y="12" width="188" height="116" rx="10" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
      <rect x="16" y="12" width="188" height="24" rx="10" fill="#EFF8FF" />
      <rect x="28" y="20" width="70" height="8" rx="4" fill="#03ABF2" fillOpacity="0.4" />

      {/* Row 1 */}
      <rect x="28" y="45" width="74" height="18" rx="4" fill="#F8FAFC" stroke="#CBD5E1" />
      <rect x="34" y="52" width="42" height="4" rx="2" fill="#475569" />
      <rect x="110" y="45" width="82" height="18" rx="4" fill="#F8FAFC" stroke="#CBD5E1" />
      <rect x="116" y="52" width="56" height="4" rx="2" fill="#64748B" />

      {/* Row 2 */}
      <rect x="28" y="70" width="74" height="18" rx="4" fill="#F8FAFC" stroke="#CBD5E1" />
      <rect x="34" y="77" width="48" height="4" rx="2" fill="#475569" />
      <rect x="110" y="70" width="82" height="18" rx="4" fill="#F8FAFC" stroke="#CBD5E1" />
      <rect x="116" y="77" width="48" height="4" rx="2" fill="#64748B" />

      {/* Done CTA */}
      <rect x="134" y="98" width="58" height="20" rx="5" fill="#03ABF2" />
      <rect x="148" y="106" width="30" height="4" rx="2" fill="#FFFFFF" />
      {/* AI sparkle */}
      <path d="M40 100 L43 106 L49 109 L43 112 L40 118 L37 112 L31 109 L37 106 Z" fill="#7C3AED" />
    </svg>
  );
}

export function Step3Illustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-32 w-full max-w-[220px]', className)}
      aria-hidden="true"
    >
      {/* Laptop */}
      <rect x="22" y="22" width="114" height="74" rx="8" fill="#1E293B" />
      <rect x="28" y="28" width="102" height="62" rx="4" fill="#BAE6FD" />
      <rect x="44" y="42" width="70" height="14" rx="4" fill="#FFFFFF" />
      <rect x="44" y="62" width="32" height="16" rx="4" fill="#22C55E" />
      <rect x="82" y="62" width="32" height="16" rx="4" fill="#03ABF2" />
      <path d="M12 96 H146 L140 106 H18 Z" fill="#CBD5E1" />

      {/* Tablet */}
      <rect x="118" y="54" width="52" height="68" rx="7" fill="#334155" />
      <rect x="123" y="61" width="42" height="54" rx="3" fill="#FFFFFF" />
      <circle cx="144" cy="77" r="10" fill="#F59E0B" />
      <rect x="129" y="93" width="30" height="6" rx="2" fill="#03ABF2" />
      <rect x="129" y="103" width="22" height="6" rx="2" fill="#E2E8F0" />

      {/* Printable Worksheet */}
      <rect x="158" y="18" width="46" height="58" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
      <rect x="165" y="26" width="28" height="4" rx="2" fill="#1F2937" />
      <line x1="165" y1="38" x2="196" y2="38" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="165" y1="47" x2="192" y2="47" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="165" y1="56" x2="196" y2="56" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="169" cy="66" r="3" fill="#22C55E" />
    </svg>
  );
}

export type BenefitKey =
  | 'ai'
  | 'templates'
  | 'community'
  | 'printables'
  | 'teach'
  | 'customize';

export function BenefitIcon({
  benefitKey,
  className,
}: {
  benefitKey: BenefitKey;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-12 w-12 shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="#EFF8FF" />
      {benefitKey === 'ai' && (
        <>
          <path
            d="M24 10L27.5 18.5L36 22L27.5 25.5L24 34L20.5 25.5L12 22L20.5 18.5L24 10Z"
            fill="#7C3AED"
          />
          <circle cx="35" cy="13" r="3" fill="#F59E0B" />
        </>
      )}
      {benefitKey === 'templates' && (
        <>
          <rect x="11" y="11" width="11" height="11" rx="2.5" fill="#03ABF2" />
          <rect x="26" y="11" width="11" height="11" rx="2.5" fill="#F59E0B" />
          <rect x="11" y="26" width="11" height="11" rx="2.5" fill="#22C55E" />
          <rect x="26" y="26" width="11" height="11" rx="2.5" fill="#7C3AED" />
        </>
      )}
      {benefitKey === 'community' && (
        <>
          <circle cx="19" cy="18" r="5" fill="#03ABF2" />
          <circle cx="30" cy="19" r="4" fill="#38BDF8" />
          <path d="M11 33C11 28.5 14.5 26 19 26C23.5 26 27 28.5 27 33" fill="#03ABF2" />
          <path d="M25 33C25 29.5 27.5 27.5 31 27.5C34.5 27.5 37 29.5 37 33" fill="#22C55E" />
        </>
      )}
      {benefitKey === 'printables' && (
        <>
          <rect x="13" y="11" width="22" height="10" rx="2" fill="#BAE6FD" />
          <rect x="10" y="19" width="28" height="14" rx="3" fill="#03ABF2" />
          <rect x="15" y="26" width="18" height="11" rx="2" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
          <line x1="18" y1="30" x2="30" y2="30" stroke="#94A3B8" strokeWidth="2" />
          <line x1="18" y1="34" x2="26" y2="34" stroke="#94A3B8" strokeWidth="2" />
        </>
      )}
      {benefitKey === 'teach' && (
        <>
          <path d="M12 18H31L27 13" stroke="#03ABF2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 30H17L21 35" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {benefitKey === 'customize' && (
        <>
          <circle cx="24" cy="24" r="12" fill="#03ABF2" fillOpacity="0.18" />
          <circle cx="19" cy="20" r="3" fill="#F43F5E" />
          <circle cx="28" cy="19" r="3" fill="#F59E0B" />
          <circle cx="21" cy="29" r="3" fill="#22C55E" />
          <circle cx="29" cy="28" r="3" fill="#7C3AED" />
        </>
      )}
    </svg>
  );
}

export function FeatureIllustration({
  sectionId,
  className,
}: {
  sectionId: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('w-full max-w-[320px] h-auto', className)}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="304" height="184" rx="14" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="2" />
      {sectionId === 'interactives-printables' && (
        <>
          <rect x="28" y="34" width="144" height="106" rx="8" fill="#1E293B" />
          <rect x="35" y="41" width="130" height="92" rx="4" fill="#FFFFFF" />
          <rect x="46" y="54" width="108" height="16" rx="4" fill="#E0F2FE" />
          <rect x="46" y="78" width="50" height="22" rx="4" fill="#03ABF2" />
          <rect x="104" y="78" width="50" height="22" rx="4" fill="#22C55E" />
          <rect x="188" y="42" width="100" height="128" rx="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <rect x="202" y="56" width="72" height="8" rx="3" fill="#1F2937" />
          <rect x="202" y="74" width="72" height="6" rx="2" fill="#CBD5E1" />
          <rect x="202" y="88" width="60" height="6" rx="2" fill="#CBD5E1" />
          <rect x="202" y="108" width="72" height="28" rx="4" fill="#EFF8FF" stroke="#03ABF2" />
        </>
      )}
      {sectionId === 'create-templates' && (
        <>
          <rect x="34" y="32" width="252" height="136" rx="10" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
          <rect x="52" y="50" width="90" height="12" rx="4" fill="#03ABF2" />
          <rect x="52" y="74" width="100" height="24" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
          <rect x="164" y="74" width="104" height="24" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
          <rect x="52" y="108" width="100" height="24" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
          <rect x="164" y="108" width="104" height="24" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
          <rect x="196" y="142" width="72" height="16" rx="4" fill="#22C55E" />
        </>
      )}
      {sectionId === 'switching-template' && (
        <>
          <rect x="32" y="42" width="130" height="116" rx="8" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
          <circle cx="97" cy="100" r="36" fill="#F59E0B" fillOpacity="0.2" stroke="#F59E0B" strokeWidth="3" />
          <path d="M97 64 L97 100 L125 116" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <rect x="180" y="42" width="108" height="32" rx="6" fill="#03ABF2" />
          <rect x="180" y="84" width="108" height="32" rx="6" fill="#FFFFFF" stroke="#03ABF2" strokeWidth="2" />
          <rect x="180" y="126" width="108" height="32" rx="6" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
        </>
      )}
      {sectionId === 'edit-any-activity' && (
        <>
          <rect x="42" y="34" width="150" height="132" rx="8" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
          <rect x="56" y="52" width="110" height="12" rx="4" fill="#1F2937" fillOpacity="0.8" />
          <rect x="56" y="76" width="122" height="18" rx="4" fill="#EFF8FF" />
          <rect x="56" y="102" width="122" height="18" rx="4" fill="#EFF8FF" />
          <rect x="56" y="128" width="122" height="18" rx="4" fill="#EFF8FF" />
          <circle cx="242" cy="100" r="36" fill="#7C3AED" fillOpacity="0.16" />
          <path d="M228 114 L256 86 L264 94 L236 122 L224 124 Z" fill="#7C3AED" />
        </>
      )}
      {sectionId === 'visual-styles' && (
        <>
          <rect x="28" y="36" width="80" height="128" rx="8" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
          <rect x="120" y="36" width="80" height="128" rx="8" fill="#BAE6FD" stroke="#03ABF2" strokeWidth="2" />
          <circle cx="160" cy="78" r="14" fill="#FFFFFF" />
          <rect x="212" y="36" width="80" height="128" rx="8" fill="#0E7490" />
          <circle cx="240" cy="80" r="6" fill="#67E8F9" fillOpacity="0.6" />
          <circle cx="264" cy="112" r="9" fill="#67E8F9" fillOpacity="0.5" />
        </>
      )}
      {sectionId === 'student-assignments' && (
        <>
          <rect x="32" y="32" width="256" height="136" rx="10" fill="#FFFFFF" stroke="#D8E2E8" strokeWidth="2" />
          <rect x="52" y="114" width="32" height="36" rx="4" fill="#03ABF2" />
          <rect x="96" y="88" width="32" height="62" rx="4" fill="#22C55E" />
          <rect x="140" y="64" width="32" height="86" rx="4" fill="#16A34A" />
          <rect x="184" y="102" width="32" height="48" rx="4" fill="#F59E0B" />
          <rect x="228" y="76" width="32" height="74" rx="4" fill="#7C3AED" />
          <rect x="52" y="44" width="110" height="10" rx="3" fill="#1F2937" fillOpacity="0.7" />
        </>
      )}
      {sectionId === 'sharing-teachers' && (
        <>
          <circle cx="86" cy="100" r="24" fill="#03ABF2" />
          <circle cx="234" cy="64" r="20" fill="#22C55E" />
          <circle cx="234" cy="136" r="20" fill="#F59E0B" />
          <line x1="108" y1="92" x2="214" y2="68" stroke="#03ABF2" strokeWidth="3" strokeDasharray="5 4" />
          <line x1="108" y1="108" x2="214" y2="132" stroke="#03ABF2" strokeWidth="3" strokeDasharray="5 4" />
          <rect x="68" y="94" width="36" height="12" rx="4" fill="#FFFFFF" />
        </>
      )}
      {sectionId === 'embedding-website' && (
        <>
          <rect x="30" y="28" width="260" height="144" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="30" y="28" width="260" height="24" rx="10" fill="#E2E8F0" />
          <circle cx="46" cy="40" r="4" fill="#EF4444" />
          <circle cx="58" cy="40" r="4" fill="#F59E0B" />
          <circle cx="70" cy="40" r="4" fill="#22C55E" />
          <rect x="48" y="64" width="224" height="92" rx="6" fill="#EFF8FF" stroke="#03ABF2" strokeWidth="2" strokeDasharray="6 4" />
          <path d="M138 100 L124 110 L138 120" stroke="#03ABF2" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M182 100 L196 110 L182 120" stroke="#03ABF2" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="166" y1="96" x2="154" y2="124" stroke="#7C3AED" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function EmptyStateIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-28 w-44', className)}
      aria-hidden="true"
    >
      <rect x="28" y="18" width="124" height="86" rx="10" fill="#EFF8FF" stroke="#BAE6FD" strokeWidth="2" />
      <rect x="44" y="34" width="92" height="12" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
      <rect x="44" y="54" width="72" height="10" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
      <rect x="44" y="72" width="54" height="10" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
      <circle cx="138" cy="84" r="18" fill="#03ABF2" />
      <path d="M138 76 V92 M130 84 H146" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CoppaBadgeSvg({ label, className }: { label: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 144 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-10 w-auto', className)}
      role="img"
      aria-label={label}
    >
      <rect x="1" y="1" width="142" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <path d="M22 10 L32 14 V22 C32 28 27 32 22 34 C17 32 12 28 12 22 V14 L22 10 Z" fill="#03ABF2" />
      <path d="M18 22 L21 25 L27 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="41" y="19" fill="#1F2937" fontSize="10" fontWeight="800" fontFamily="sans-serif">
        COPPA
      </text>
      <text x="41" y="31" fill="#5A6577" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">
        Student Privacy Safe
      </text>
    </svg>
  );
}

export function FerpaBadgeSvg({ label, className }: { label: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 144 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-10 w-auto', className)}
      role="img"
      aria-label={label}
    >
      <rect x="1" y="1" width="142" height="42" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <path d="M22 10 L32 14 V22 C32 28 27 32 22 34 C17 32 12 28 12 22 V14 L22 10 Z" fill="#16A34A" />
      <path d="M18 22 L21 25 L27 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="41" y="19" fill="#1F2937" fontSize="10" fontWeight="800" fontFamily="sans-serif">
        FERPA
      </text>
      <text x="41" y="31" fill="#5A6577" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">
        Classroom Ready
      </text>
    </svg>
  );
}
