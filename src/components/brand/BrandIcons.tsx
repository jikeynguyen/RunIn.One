import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Official RunIn.One "Memory" Concentric Diamond Glyph
 * Mirrors the exact geometric motif from https://runin.one/vision/?lang=vi
 */
export const MemoryDiamondGlyph: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2L22 12L12 22L2 12ZM12 7L17 12L12 17L7 12Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="miter"
    />
    <path d="M10 10H14V14H10Z" fill="currentColor" />
  </svg>
);

/**
 * Official RunIn.One Square Icon Mark (Navy + White 1 + Gold Leaf)
 */
export const RunInOneMark: React.FC<IconProps> = ({ className = 'h-9 w-9' }) => (
  <img
    src="./logo-icon.jpg"
    alt="RunIn.One"
    className={`${className} rounded-xl object-cover select-none`}
  />
);

/**
 * Official RunIn.One Full Lockup Logo with Wordmark ("RunIn.One — AI for Business Operations")
 */
export const RunInOneFullLogo: React.FC<IconProps> = ({ className = 'h-20 w-auto' }) => (
  <img
    src="./logo-full.jpg"
    alt="RunIn.One — AI for Business Operations"
    className={`${className} object-contain select-none`}
  />
);

/**
 * Subtle geometric nexus emblem (mapped to MemoryDiamondGlyph for 100% brand unity)
 */
export const NexusIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <MemoryDiamondGlyph className={className} />
);

/**
 * Custom cohesive brand icons for RunIn One's 6 existing software systems
 */
export const SystemBrandIcon: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'h-5 w-5',
}) => {
  switch (id) {
    case 'bidding':
    case 'sys-bidding':
      // Architectural dossier + precision checkmark seal
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 3.75H14.25L18.75 8.25V19.5C18.75 20.19 18.19 20.75 17.5 20.75H6.5C5.81 20.75 5.25 20.19 5.25 19.5V5C5.25 4.31 5.81 3.75 6.5 3.75Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M14 3.75V8.5H18.75" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path
            d="M8.75 14.25L11 16.5L15.5 12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'eshop':
    case 'sys-eshop':
      // Isometric inventory cube + commerce frame
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.25L19.5 7.5V16.5L12 20.75L4.5 16.5V7.5L12 3.25Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 12L19.5 7.5M12 12L4.5 7.5M12 12V20.75" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );

    case 'misa':
    case 'sys-misa':
      // Clean ledger / financial balance columns
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M3.5 9.25H20.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8 14.75V13.25M12 15.75V12.25M16 14.75V11.75" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case 'zalo':
    case 'sys-zalo':
      // Refined speech mark with subtle Z-stroke
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 17.5L4.25 20.25L7.5 19.25C8.85 19.9 10.38 20.25 12 20.25C16.83 20.25 20.75 16.67 20.75 12.25C20.75 7.83 16.83 4.25 12 4.25C7.17 4.25 3.25 7.83 3.25 12.25C3.25 14.23 4.04 16.05 5 17.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M9 9.75H15L9.25 14.75H15.25"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'hrm':
    case 'sys-hrm':
      // Architectural org-structure icon
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="7.25" r="2.75" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="6.25" cy="16.75" r="2.25" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="17.75" cy="16.75" r="2.25" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M12 10V13M12 13H6.25V14.5M12 13H17.75V14.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'docs':
    case 'sys-docs':
    default:
      // Vault / layered archive
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 7.5C4.5 6.4 5.4 5.5 6.5 5.5H10L11.75 7.5H17.5C18.6 7.5 19.5 8.4 19.5 9.5V16.5C19.5 17.6 18.6 18.5 17.5 18.5H6.5C5.4 18.5 4.5 17.6 4.5 16.5V7.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M8.5 12.5H15.5M8.5 15.25H13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Refined editorial duotone icons for the 4-step plain-language story (zero emojis)
 */
export const StoryStepIcon: React.FC<{ step: 1 | 2 | 3 | 4; className?: string }> = ({
  step,
  className = 'h-9 w-9',
}) => {
  if (step === 1) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#F1F5F9" />
        <path d="M12 10.5H20.5L24.5 14.5V25.5H12V10.5Z" stroke="#0F172A" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M20 10.5V15H24.5" stroke="#0F172A" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M15 18.5H21.5M15 21.75H19.5" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#EFF6FF" />
        <circle cx="17" cy="17" r="6" stroke="#1D4ED8" strokeWidth="1.8" />
        <path d="M21.5 21.5L25.5 25.5" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
        <path d="M14.8 17L16.4 18.6L19.4 15.6" stroke="#0EA5E9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (step === 3) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#ECFDF5" />
        <rect x="10.5" y="10.5" width="15" height="15" rx="4" stroke="#047857" strokeWidth="1.8" />
        <path d="M14.5 18.2L17 20.7L21.8 15.5" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#EEF2FF" />
      <circle cx="12.5" cy="18" r="2.5" stroke="#3730A3" strokeWidth="1.7" />
      <circle cx="23.5" cy="12.5" r="2.5" stroke="#4F46E5" strokeWidth="1.7" />
      <circle cx="23.5" cy="23.5" r="2.5" stroke="#4F46E5" strokeWidth="1.7" />
      <path d="M15 16.8L21.2 13.7M15 19.2L21.2 22.3" stroke="#6366F1" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
};
