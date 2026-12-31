import React from 'react';
import { TrackId } from '../types/sequencer';

export const WaveformLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-3' }) => (
  <svg viewBox="0 0 18 12" fill="currentColor" className={className} aria-hidden="true">
    <rect x="0" y="4" width="2" height="4" />
    <rect x="3.5" y="1.5" width="2" height="9" />
    <rect x="7" y="0" width="2" height="12" />
    <rect x="10.5" y="2.5" width="2" height="7" />
    <rect x="14" y="4.5" width="2" height="3" />
  </svg>
);

export const RotaryDialIcon: React.FC<{ angleDeg?: number; className?: string }> = ({
  angleDeg = 0,
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <circle cx="14" cy="14" r="10.5" stroke="currentColor" strokeWidth="2" />
    <circle
      cx="14"
      cy="14"
      r="7.2"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeDasharray="2 2.2"
    />
    <g transform={`rotate(${angleDeg} 14 14)`}>
      <circle cx="14" cy="14" r="3" fill="currentColor" />
      <line x1="14" y1="14" x2="14" y2="5.5" stroke="currentColor" strokeWidth="2.2" />
    </g>
  </svg>
);

export const ButtonBadgeGlyph: React.FC<{ letter: 'A' | 'B'; inverted?: boolean }> = ({
  letter,
  inverted = false,
}) => (
  <span
    className={`inline-flex h-[13px] w-[13px] items-center justify-center rounded-full text-[8.5px] font-bold leading-none ${
      inverted ? 'bg-[#c2c8c0] text-[#151916]' : 'bg-[#151916] text-[#c2c8c0]'
    }`}
  >
    {letter}
  </span>
);

export const CrankNoteGlyph: React.FC<{ className?: string }> = ({ className = 'w-3 h-3' }) => (
  <svg viewBox="0 0 14 14" fill="currentColor" className={className} aria-hidden="true">
    <circle cx="4.5" cy="10" r="2.3" />
    <path d="M6.4 10V3l5-1.5V8" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <circle cx="10" cy="8.5" r="2" />
  </svg>
);

export const TrackIcon: React.FC<{ id: TrackId; className?: string }> = ({
  id,
  className = 'w-7 h-7',
}) => {
  switch (id) {
    case 'kick':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="10.5" />
          <circle cx="16" cy="16" r="6.5" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="2.8" fill="currentColor" />
          <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="24" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="8" cy="24" r="1" fill="currentColor" stroke="none" />
          <circle cx="24" cy="24" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'bass':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
          <path d="M4 19L16 8l12 5-12 11-12-5Z" strokeLinejoin="round" />
          <path d="M9 17.5l3-2.5M13 19l3-2.5M17 20.5l3-2.5" strokeWidth="1.5" />
          <circle cx="19" cy="13" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="22.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
          <path d="M4 19v3l12 5 12-5v-9" strokeWidth="1.4" />
        </svg>
      );
    case 'hat':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <line x1="16" y1="6" x2="16" y2="27" />
          <ellipse cx="16" cy="14" rx="10" ry="2.2" />
          <path d="M7 17.5h18" />
          <path d="M11 27l5-4 5 4" />
          <circle cx="16" cy="6" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'open':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <line x1="16" y1="5" x2="16" y2="27" />
          <ellipse cx="16" cy="11" rx="9.5" ry="2.2" />
          <ellipse cx="16" cy="17.5" rx="9.5" ry="2.2" />
          <path d="M10.5 27l5.5-4.5 5.5 4.5" />
          <path d="M5 14l2 0M25 14l2 0" strokeWidth="1.4" />
        </svg>
      );
    case 'snare':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <ellipse cx="16" cy="11.5" rx="9.5" ry="3.3" />
          <path d="M6.5 11.5v8.5c0 1.8 4.2 3.3 9.5 3.3s9.5-1.5 9.5-3.3v-8.5" />
          <line x1="10" y1="14.2" x2="10" y2="22" strokeWidth="1.3" />
          <line x1="16" y1="14.8" x2="16" y2="23.2" strokeWidth="1.3" />
          <line x1="22" y1="14.2" x2="22" y2="22" strokeWidth="1.3" />
          <line x1="7" y1="5.5" x2="18" y2="11" strokeWidth="1.5" />
          <line x1="25" y1="5.5" x2="14" y2="11" strokeWidth="1.5" />
        </svg>
      );
    case 'clap':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M7 22l9-9 4 4-9 9H7v-4Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M13 10l3 3M17 6l1 4M22 8l-2 3.5" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10 19l11-11 3.5 3.5-11 11" strokeLinejoin="round" />
          <line x1="13" y1="24" x2="24" y2="13" strokeWidth="1.6" />
        </svg>
      );
    case 'perc':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
          <ellipse cx="11" cy="12" rx="5.5" ry="2.5" />
          <path d="M5.5 12l1.6 12c.3 1.2 1.8 2 3.9 2s3.6-.8 3.9-2l1.6-12" />
          <ellipse cx="22" cy="13.5" rx="4.5" ry="2" />
          <path d="M17.5 13.5l1.3 10c.2 1 1.4 1.7 3.2 1.7s3-.7 3.2-1.7l1.3-10" />
          <line x1="7.5" y1="15.5" x2="14.5" y2="15.5" strokeWidth="1.2" />
          <line x1="19" y1="16.5" x2="25" y2="16.5" strokeWidth="1.2" />
        </svg>
      );
    case 'stab':
      return (
        <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19 4L8 17h7l-2.5 11L24 14h-7.2L19 4Z" />
        </svg>
      );
    case 'chord':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="4" y="8" width="24" height="16" rx="1" />
          <line x1="10" y1="8" x2="10" y2="24" strokeWidth="1.3" />
          <line x1="16" y1="8" x2="16" y2="24" strokeWidth="1.3" />
          <line x1="22" y1="8" x2="22" y2="24" strokeWidth="1.3" />
          <rect x="8.1" y="8" width="3.8" height="9" fill="currentColor" stroke="none" />
          <rect x="14.1" y="8" width="3.8" height="9" fill="currentColor" stroke="none" />
          <rect x="20.1" y="8" width="3.8" height="9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'pluck':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path
            d="M16 26C10.5 22 6.5 16.5 6.5 11.2 6.5 7.5 9.5 5.5 13 5.5c2 0 3 1.2 3 1.2s1-1.2 3-1.2c3.5 0 6.5 2 6.5 5.7 0 5.3-4 10.8-9.5 14.8Z"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="14" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'lead':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="4" y="7" width="24" height="18" rx="1.5" />
          <polyline points="6,20 11,11 11,20 17,11 17,20 23,11 26,16" strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      );
    case 'fx':
    default:
      return (
        <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16 3l2.4 9.2L27 9l-5.6 7L27 23l-8.6-3.2L16 29l-2.4-9.2L5 23l5.6-7L5 9l8.6 3.2L16 3Z" />
        </svg>
      );
  }
};
