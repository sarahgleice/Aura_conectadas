import { useCallback, useEffect, useRef, useState } from 'react';
import auraSymbol from '../assets/aura-symbol.png';
import { usePreferences } from '../contexts/PreferencesContext';
import '../styles/login-transition.css';

export interface AuraLoginTransitionProps {
  onBackdropCovered: () => void;
  onRevealStart: () => void;
  onComplete: () => void;
}

const SYMBOL_SIZE = 252;
const STAR_CUTOUT_PATH =
  'M 127 91 Q 133 120 162 126 Q 133 132 127 160 Q 121 132 92 126 Q 121 120 127 91 Z';

function detectReducedMotion(prefReducedMotion: boolean): boolean {
  if (prefReducedMotion) {
    return true;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return true;
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-aura-reduced-motion') === 'true';
  }
  return false;
}

export function AuraLoginTransition({
  onBackdropCovered,
  onRevealStart,
  onComplete,
}: AuraLoginTransitionProps) {
  const { preferences } = usePreferences();
  const [reducedMotion] = useState<boolean>(() => detectReducedMotion(preferences.reducedMotion));
  const [ready, setReady] = useState(false);
  const [revealing, setRevealing] = useState(false);

  const onBackdropCoveredRef = useRef(onBackdropCovered);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onBackdropCoveredRef.current = onBackdropCovered;
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const coveredTriggeredRef = useRef(false);
  const revealTriggeredRef = useRef(false);
  const completedRef = useRef(false);
  const prevOverflowRef = useRef<string>('');

  const restoreScrollLock = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = prevOverflowRef.current;
    }
  }, []);

  // Lock body scroll while transition overlay is active
  useEffect(() => {
    prevOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      restoreScrollLock();
    };
  }, [restoreScrollLock]);

  // Decode official symbol asset before launching timeline (80ms max fallback)
  useEffect(() => {
    let active = true;
    const markReady = () => {
      if (active) {
        setReady(true);
      }
    };

    const fallbackTimer = window.setTimeout(markReady, 80);
    const img = new Image();
    img.src = auraSymbol;

    if (img.complete) {
      window.clearTimeout(fallbackTimer);
      markReady();
    } else if (typeof img.decode === 'function') {
      img
        .decode()
        .then(() => {
          window.clearTimeout(fallbackTimer);
          markReady();
        })
        .catch(() => {
          window.clearTimeout(fallbackTimer);
          markReady();
        });
    } else {
      img.onload = () => {
        window.clearTimeout(fallbackTimer);
        markReady();
      };
      img.onerror = () => {
        window.clearTimeout(fallbackTimer);
        markReady();
      };
    }

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  // Deterministic timeline (~2.62s normal, ~540ms reduced motion)
  useEffect(() => {
    if (!ready) {
      return;
    }

    const coverDelay = reducedMotion ? 120 : 380;
    const revealDelay = reducedMotion ? 360 : 2120;
    const completeDelay = reducedMotion ? 540 : 2620;

    const coverTimer = window.setTimeout(() => {
      if (!coveredTriggeredRef.current) {
        coveredTriggeredRef.current = true;
        onBackdropCoveredRef.current();
      }
    }, coverDelay);

    const revealTimer = window.setTimeout(() => {
      if (!revealTriggeredRef.current) {
        revealTriggeredRef.current = true;
        setRevealing(true);
        restoreScrollLock();
        onRevealStartRef.current();
      }
    }, revealDelay);

    const completeTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        restoreScrollLock();
        onCompleteRef.current();
      }
    }, completeDelay);

    return () => {
      window.clearTimeout(coverTimer);
      window.clearTimeout(revealTimer);
      window.clearTimeout(completeTimer);
    };
  }, [ready, reducedMotion, restoreScrollLock]);

  const rootClassName = [
    'aura-login-transition',
    ready ? 'aura-login-transition--active' : '',
    reducedMotion ? 'aura-login-transition--reduced' : '',
    revealing ? 'aura-login-transition--revealing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClassName} role="status" aria-label="Entrando na AURA">
      <div className="aura-login-transition__atmosphere" aria-hidden="true" />

      <div className="aura-login-transition__stage" aria-hidden="true">
        <div className="aura-login-transition__halo" />

        <div className="aura-login-transition__symbol-wrap">
          <svg
            className="aura-login-transition__symbol-svg"
            viewBox={`0 0 ${SYMBOL_SIZE} ${SYMBOL_SIZE}`}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <filter id="aura-login-star-feather" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" />
              </filter>

              <mask id="aura-login-mask-star">
                <path
                  d={STAR_CUTOUT_PATH}
                  fill="#ffffff"
                  filter="url(#aura-login-star-feather)"
                />
              </mask>
            </defs>

            <image
              href={auraSymbol}
              x="0"
              y="0"
              width={SYMBOL_SIZE}
              height={SYMBOL_SIZE}
              className="aura-login-transition__symbol-base"
            />

            <image
              href={auraSymbol}
              x="0"
              y="0"
              width={SYMBOL_SIZE}
              height={SYMBOL_SIZE}
              mask="url(#aura-login-mask-star)"
              className="aura-login-transition__star-wink"
            />
          </svg>
        </div>

        <div className="aura-login-transition__star-glint">
          <div className="aura-login-transition__star-glint-core" />
          <div className="aura-login-transition__star-glint-h" />
          <div className="aura-login-transition__star-glint-v" />
        </div>
      </div>
    </div>
  );
}
