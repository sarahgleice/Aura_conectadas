import auraLogoFull from '../assets/aura-logo-full.png';
import auraLogoFullDark from '../assets/aura-logo-full-dark.png';
import auraSymbol from '../assets/aura-symbol.png';

export interface AuraLogoProps {
  size?: number;
  variant?: 'symbol' | 'full';
  tone?: 'light' | 'dark';
  alt?: string;
  className?: string;
}

export function AuraLogo({
  size = 36,
  variant = 'symbol',
  tone = 'light',
  alt,
  className,
}: AuraLogoProps) {
  const isFull = variant === 'full';
  const resolvedAlt = alt ?? (isFull ? 'AURA' : '');
  const src = isFull ? (tone === 'dark' ? auraLogoFullDark : auraLogoFull) : auraSymbol;

  return (
    <img
      src={src}
      alt={resolvedAlt}
      aria-hidden={resolvedAlt === '' ? true : undefined}
      className={className}
      draggable={false}
      decoding="async"
      style={{
        display: 'block',
        height: size,
        width: isFull ? 'auto' : size,
        objectFit: 'contain',
        flexShrink: 0,
      }}
    />
  );
}
