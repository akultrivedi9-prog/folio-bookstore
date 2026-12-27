import React from 'react';

function Motif({ motif, accent }) {
  const common = 'w-full h-full opacity-90';
  switch (motif) {
    case 'arch':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <path d="M18 68V34C18 16.327 32.327 2 50 2H70C87.673 2 102 16.327 102 34V68" stroke={accent} strokeWidth="1.5" />
          <path d="M36 68V38C36 24.745 46.745 14 60 14C73.255 14 84 24.745 84 38V68" stroke={accent} strokeWidth="1.2" opacity="0.65" />
          <circle cx="60" cy="40" r="9" fill={accent} opacity="0.85" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          {[12, 36, 60, 84, 108].map((x) => (
            <line key={x} x1={x} y1="6" x2={x} y2="66" stroke={accent} strokeWidth="1" opacity="0.45" />
          ))}
          {[14, 36, 58].map((y) => (
            <line key={y} x1="8" y1={y} x2="112" y2={y} stroke={accent} strokeWidth="1" opacity="0.45" />
          ))}
          <rect x="36" y="14" width="24" height="22" fill={accent} opacity="0.85" />
          <circle cx="84" cy="36" r="8" fill={accent} opacity="0.65" />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          {[18, 32, 46, 60].map((y, idx) => (
            <path
              key={y}
              d={`M4 ${y} Q 30 ${y - 10} 60 ${y} T 116 ${y}`}
              stroke={accent}
              strokeWidth={idx === 1 ? 1.8 : 1.1}
              opacity={0.95 - idx * 0.16}
            />
          ))}
          <circle cx="92" cy="14" r="6" fill={accent} opacity="0.9" />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <circle cx="60" cy="36" r="28" stroke={accent} strokeWidth="1.2" opacity="0.45" />
          <circle cx="60" cy="36" r="19" stroke={accent} strokeWidth="1.3" opacity="0.7" />
          <circle cx="60" cy="36" r="10" fill={accent} opacity="0.9" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <polygon points="60,4 102,36 60,68 18,36" stroke={accent} strokeWidth="1.4" opacity="0.8" />
          <polygon points="60,16 86,36 60,56 34,36" stroke={accent} strokeWidth="1" opacity="0.55" />
          <polygon points="60,26 72,36 60,46 48,36" fill={accent} opacity="0.9" />
        </svg>
      );
    case 'steps':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <rect x="14" y="48" width="22" height="18" fill={accent} opacity="0.4" />
          <rect x="42" y="32" width="22" height="34" fill={accent} opacity="0.65" />
          <rect x="70" y="14" width="22" height="52" fill={accent} opacity="0.9" />
          <line x1="10" y1="66" x2="110" y2="66" stroke={accent} strokeWidth="1.4" />
        </svg>
      );
    case 'type':
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <text x="60" y="54" textAnchor="middle" fill={accent} fontFamily="Georgia, serif" fontSize="60" fontStyle="italic">
            Aa
          </text>
          <line x1="12" y1="62" x2="108" y2="62" stroke={accent} strokeWidth="1" opacity="0.6" />
        </svg>
      );
    case 'leaf':
    default:
      return (
        <svg viewBox="0 0 120 72" className={common} fill="none">
          <path d="M60 66V10" stroke={accent} strokeWidth="1.3" />
          <path d="M60 54C42 50 32 38 30 24C44 26 56 36 60 54Z" fill={accent} opacity="0.72" />
          <path d="M60 44C78 40 88 28 90 14C76 16 64 26 60 44Z" stroke={accent} strokeWidth="1.4" />
          <circle cx="60" cy="10" r="3" fill={accent} />
        </svg>
      );
  }
}

export default function BookCover({
  title,
  author,
  category = '',
  palette,
  coverUrl = '',
  size = 'md',
  className = '',
}) {
  const p = palette || { bg: '#2D4338', accent: '#E2B47A', text: '#F7F2E8', muted: '#B8C8BE', motif: 'arch' };

  const sizeStyles = {
    xs: { title: 'text-[9px] leading-[1.12]', author: 'text-[7px]', pad: 'p-1.5', motifH: 'h-6' },
    sm: { title: 'text-[11px] leading-[1.15]', author: 'text-[8.5px]', pad: 'p-2.5', motifH: 'h-9' },
    md: { title: 'text-[15px] leading-[1.16]', author: 'text-[9px] tracking-[0.09em]', pad: 'p-4', motifH: 'h-14' },
    lg: { title: 'text-[22px] sm:text-[26px] leading-[1.12]', author: 'text-[12px]', pad: 'p-6 sm:p-7', motifH: 'h-24' },
  }[size] || { title: 'text-[15px] leading-[1.16]', author: 'text-[9px] tracking-[0.09em]', pad: 'p-4', motifH: 'h-14' };

  if (coverUrl) {
    return (
      <div
        className={`relative aspect-[2/3] w-full overflow-hidden rounded-[3px] book-jacket select-none bg-[#2A2622] ${className}`}
      >
        <img src={coverUrl} alt={title} className="w-full h-full object-cover" />
        <div className="spine-groove absolute inset-y-0 left-0 w-[6px] pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-[3px] book-jacket select-none flex flex-col justify-between ${sizeStyles.pad} ${className}`}
      style={{
        backgroundColor: p.bg,
        color: p.text,
      }}
    >
      {/* Subtle spine groove */}
      <div className="spine-groove absolute inset-y-0 left-0 w-[8px] pointer-events-none" />
      {/* Subtle paper sheen */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.08]"
        style={{
          backgroundImage: 'radial-gradient(circle at 80% 15%, #ffffff 0%, transparent 55%)',
        }}
      />
      {/* Inset ornamental hairline */}
      {size !== 'xs' && (
        <div
          className="absolute inset-[7px] left-[12px] pointer-events-none opacity-25 rounded-[1px]"
          style={{ border: `1px solid ${p.accent}` }}
        />
      )}

      <div className="relative z-10 pl-1.5">
        {category && size !== 'xs' && size !== 'sm' && (
          <div
            className="text-[9px] uppercase tracking-[0.22em] font-medium mb-2 opacity-85"
            style={{ color: p.accent }}
          >
            {category}
          </div>
        )}
        <div className={`font-editorial font-medium tracking-[-0.01em] line-clamp-4 ${sizeStyles.title}`}>
          {title}
        </div>
      </div>

      <div className={`relative z-10 pl-1.5 ${sizeStyles.motifH} flex items-center justify-center my-1`}>
        <Motif motif={p.motif} accent={p.accent} />
      </div>

      <div className="relative z-10 pl-1.5 border-t pt-1.5" style={{ borderColor: `${p.accent}44` }}>
        <div
          className={`uppercase tracking-[0.14em] font-medium truncate ${sizeStyles.author}`}
          style={{ color: p.muted }}
        >
          {author}
        </div>
      </div>
    </div>
  );
}
