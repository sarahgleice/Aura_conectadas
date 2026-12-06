import auraLogoFull from '../assets/aura-logo-full.png';
import auraSymbol from '../assets/aura-symbol.png';

export interface AuraLogoProps {
  size?: number;
  variant?: 'symbol' | 'full';
  alt?: string;
  className?: string;
}

export function AuraLogo({
  size = 36,
  variant = 'symbol',
  alt,
  className,
}: AuraLogoProps) {
  const isFull = variant === 'full';
  const resolvedAlt = alt ?? (isFull ? 'AURA' : '');

  return (
    <img
      src={isFull ? auraLogoFull : auraSymbol}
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
