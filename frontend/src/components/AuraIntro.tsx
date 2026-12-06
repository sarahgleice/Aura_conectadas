import { useCallback, useEffect, useRef, useState } from 'react';
import auraSymbol from '../assets/aura-symbol.png';
import { usePreferences } from '../contexts/PreferencesContext';
import '../styles/aura-intro.css';

export interface AuraIntroProps {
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
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-aura-reduced-motion') === 'true';
  }
  return false;
}

export function AuraIntro({ onRevealStart, onComplete }: AuraIntroProps) {
  const { preferences } = usePreferences();
  const [reducedMotion] = useState<boolean>(() => detectReducedMotion(preferences.reducedMotion));
  const [ready, setReady] = useState(false);
  const [revealing, setRevealing] = useState(false);

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const revealTriggeredRef = useRef(false);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const prevOverflowRef = useRef<string>('');

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const restoreScrollLock = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = prevOverflowRef.current;
    }
  }, []);

  const triggerReveal = useCallback(() => {
    if (!revealTriggeredRef.current) {
      revealTriggeredRef.current = true;
      setRevealing(true);
      restoreScrollLock();
      onRevealStartRef.current();
    }
  }, [restoreScrollLock]);

  const finishIntro = useCallback(() => {
    if (!completedRef.current) {
      completedRef.current = true;
      restoreScrollLock();
      onCompleteRef.current();
    }
  }, [restoreScrollLock]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) {
      return;
    }
    clearScheduledTimers();
    triggerReveal();
    const fadeMs = reducedMotion ? 60 : 380;
    const doneTimer = window.setTimeout(finishIntro, fadeMs);
    timersRef.current.push(doneTimer);
  }, [clearScheduledTimers, finishIntro, reducedMotion, triggerReveal]);

  // Lock body scroll while intro overlay is mounted
  useEffect(() => {
    prevOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflowRef.current;
    };
  }, []);

  // Decode official symbol asset before starting CSS choreography (150ms max fallback)
  useEffect(() => {
    let active = true;
    const markReady = () => {
      if (active) {
        setReady(true);
      }
    };

    const fallbackTimer = window.setTimeout(markReady, 150);
    const img = new Image();
    img.src = auraSymbol;

    if (typeof img.decode === 'function') {
      img
        .decode()
        .then(markReady)
        .catch(markReady);
    } else if (img.complete) {
      markReady();
    } else {
      img.onload = markReady;
      img.onerror = markReady;
    }

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  // Schedule deterministic timeline independent of CSS animationend (safe for reduced-motion)
  useEffect(() => {
    if (!ready) {
      return;
    }

    const revealDelay = reducedMotion ? 550 : 5200;
    const completeDelay = reducedMotion ? 900 : 6000;

    const revealTimer = window.setTimeout(triggerReveal, revealDelay);
    const completeTimer = window.setTimeout(finishIntro, completeDelay);
    timersRef.current.push(revealTimer, completeTimer);

    return () => {
      clearScheduledTimers();
    };
  }, [clearScheduledTimers, finishIntro, ready, reducedMotion, triggerReveal]);

  // Allow Escape key to skip discreetly
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleSkip]);

  const rootClassName = [
    'aura-intro',
    ready ? 'aura-intro--active' : '',
    reducedMotion ? 'aura-intro--reduced' : '',
    revealing ? 'aura-intro--revealing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rootClassName}
      role="region"
      aria-label="Abertura da AURA"
    >
      {/* Scene 1: Atmospheric deep-blue depth & awakening center light */}
      <div className="aura-intro__atmosphere" aria-hidden="true" />
      <div className="aura-intro__depth-rings" aria-hidden="true" />
      <div className="aura-intro__spark" aria-hidden="true" />

      {/* Scene 2: Responsive full-viewport converging indigo (#6555D9) & violet (#A18BFF) beams */}
      <svg
        className="aura-intro__beams"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="aura-beam-blur" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="8" />
          </filter>

          <linearGradient id="aura-grad-indigo-ltr" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6555D9" stopOpacity="0" />
            <stop offset="55%" stopColor="#6555D9" stopOpacity="0.9" />
            <stop offset="92%" stopColor="#A18BFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id="aura-grad-indigo-rtl" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#6555D9" stopOpacity="0" />
            <stop offset="55%" stopColor="#6555D9" stopOpacity="0.9" />
            <stop offset="92%" stopColor="#A18BFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id="aura-grad-violet-rtl" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#A18BFF" stopOpacity="0" />
            <stop offset="52%" stopColor="#A18BFF" stopOpacity="0.92" />
            <stop offset="90%" stopColor="#DDD3FF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id="aura-grad-violet-ltr" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#A18BFF" stopOpacity="0" />
            <stop offset="52%" stopColor="#A18BFF" stopOpacity="0.92" />
            <stop offset="90%" stopColor="#DDD3FF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Beam 1: Indigo left-upper -> NW petal */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--1"
          d="M -60 220 C 220 140, 480 180, 610 310 C 675 375, 680 415, 705 435"
          pathLength={100}
          stroke="#6555D9"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--1"
          d="M -60 220 C 220 140, 480 180, 610 310 C 675 375, 680 415, 705 435"
          pathLength={100}
          stroke="url(#aura-grad-indigo-ltr)"
        />

        {/* Beam 2: Violet right-upper -> NE petal */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--2"
          d="M 1500 240 C 1220 150, 960 190, 835 320 C 770 385, 765 415, 735 435"
          pathLength={100}
          stroke="#A18BFF"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--2"
          d="M 1500 240 C 1220 150, 960 190, 835 320 C 770 385, 765 415, 735 435"
          pathLength={100}
          stroke="url(#aura-grad-violet-rtl)"
        />

        {/* Beam 3: Indigo right-lower -> SE petal */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--3"
          d="M 1500 680 C 1220 760, 960 720, 830 590 C 765 525, 760 485, 735 465"
          pathLength={100}
          stroke="#6555D9"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--3"
          d="M 1500 680 C 1220 760, 960 720, 830 590 C 765 525, 760 485, 735 465"
          pathLength={100}
          stroke="url(#aura-grad-indigo-rtl)"
        />

        {/* Beam 4: Violet left-lower -> SW petal */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--4"
          d="M -60 660 C 220 750, 480 710, 605 580 C 670 515, 675 485, 705 465"
          pathLength={100}
          stroke="#A18BFF"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--4"
          d="M -60 660 C 220 750, 480 710, 605 580 C 670 515, 675 485, 705 465"
          pathLength={100}
          stroke="url(#aura-grad-violet-ltr)"
        />

        {/* Harmonic trail 1: Indigo mid-left */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--harmonic aura-intro__beam-trail--h1"
          d="M -60 440 C 210 380, 470 370, 645 430"
          pathLength={100}
          stroke="#6555D9"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--harmonic aura-intro__beam-core--h1"
          d="M -60 440 C 210 380, 470 370, 645 430"
          pathLength={100}
          stroke="url(#aura-grad-indigo-ltr)"
        />

        {/* Harmonic trail 2: Violet mid-right */}
        <path
          className="aura-intro__beam-trail aura-intro__beam-trail--harmonic aura-intro__beam-trail--h2"
          d="M 1500 460 C 1230 520, 970 530, 795 470"
          pathLength={100}
          stroke="#A18BFF"
          filter="url(#aura-beam-blur)"
        />
        <path
          className="aura-intro__beam-core aura-intro__beam-core--harmonic aura-intro__beam-core--h2"
          d="M 1500 460 C 1230 520, 970 530, 795 470"
          pathLength={100}
          stroke="url(#aura-grad-violet-rtl)"
        />
      </svg>

      {/* Scene 3-5: Centered symbol stage using exact unmodified aura-symbol.png */}
      <div className="aura-intro__stage-wrap" aria-hidden="true">
        <div className="aura-intro__halo" />
        <div className="aura-intro__rotational-sheen" />

        <div className="aura-intro__breath">
          <div className="aura-intro__rotator">
            <svg
              className="aura-intro__symbol-svg"
              viewBox={`0 0 ${SYMBOL_SIZE} ${SYMBOL_SIZE}`}
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="aura-mask-feather-lg" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="8" />
                </filter>
                <filter id="aura-mask-feather-md" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
                <filter id="aura-mask-feather-sm" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" />
                </filter>

                {/* Layer 1 mask: 4 outer deep-indigo lobes excluding center star */}
                <mask id="aura-mask-outer-indigo">
                  <g filter="url(#aura-mask-feather-lg)">
                    <circle cx="132" cy="52" r="44" fill="#ffffff" />
                    <circle cx="202" cy="130" r="44" fill="#ffffff" />
                    <circle cx="120" cy="200" r="44" fill="#ffffff" />
                    <circle cx="48" cy="122" r="44" fill="#ffffff" />
                  </g>
                  <path d={STAR_CUTOUT_PATH} fill="#000000" />
                </mask>

                {/* Layer 2 mask: NW + SE swirling petals excluding center star */}
                <mask id="aura-mask-petals-1">
                  <g filter="url(#aura-mask-feather-md)">
                    <path d="M 126 126 L 126 0 L 0 0 L 0 132 Z" fill="#ffffff" />
                    <path d="M 126 126 L 126 252 L 252 252 L 252 120 Z" fill="#ffffff" />
                  </g>
                  <path d={STAR_CUTOUT_PATH} fill="#000000" />
                </mask>

                {/* Layer 3 mask: NE + SW swirling petals excluding center star */}
                <mask id="aura-mask-petals-2">
                  <g filter="url(#aura-mask-feather-md)">
                    <path d="M 126 126 L 126 0 L 252 0 L 252 132 Z" fill="#ffffff" />
                    <path d="M 126 126 L 126 252 L 0 252 L 0 120 Z" fill="#ffffff" />
                  </g>
                  <path d={STAR_CUTOUT_PATH} fill="#000000" />
                </mask>

                {/* Layer 4 & Scene 5 mask: Exact central 4-pointed star */}
                <mask id="aura-mask-star">
                  <path
                    d={STAR_CUTOUT_PATH}
                    fill="#ffffff"
                    filter="url(#aura-mask-feather-sm)"
                  />
                </mask>
              </defs>

              {/* Layer 1: Outer deep indigo lobes */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                mask="url(#aura-mask-outer-indigo)"
                className="aura-intro__layer aura-intro__layer--outer"
              />

              {/* Layer 2: NW + SE petals */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                mask="url(#aura-mask-petals-1)"
                className="aura-intro__layer aura-intro__layer--petals-1"
              />

              {/* Layer 3: NE + SW petals */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                mask="url(#aura-mask-petals-2)"
                className="aura-intro__layer aura-intro__layer--petals-2"
              />

              {/* Layer 4: Central star progressive emergence */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                mask="url(#aura-mask-star)"
                className="aura-intro__layer aura-intro__layer--star"
              />

              {/* Layer 5: Unmasked pixel-exact original symbol */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                className="aura-intro__layer--full"
              />

              {/* Scene 5: Single delicate highlight blink of the existing central star */}
              <image
                href={auraSymbol}
                x="0"
                y="0"
                width={SYMBOL_SIZE}
                height={SYMBOL_SIZE}
                mask="url(#aura-mask-star)"
                className="aura-intro__layer--star-flash"
              />
            </svg>
          </div>
        </div>

        {/* Scene 5: Optical star glint aligned to the original star center */}
        <div className="aura-intro__star-glint">
          <div className="aura-intro__star-glint-core" />
          <div className="aura-intro__star-glint-h" />
          <div className="aura-intro__star-glint-v" />
        </div>
      </div>

      {/* Scene 6: Soft radial background light expansion */}
      <div className="aura-intro__light-expand" aria-hidden="true" />

      {/* Discreet accessible skip control */}
      <button
        type="button"
        className="aura-intro__skip"
        onClick={handleSkip}
        aria-label="Pular animação de abertura"
      >
        Pular intro
      </button>
    </div>
  );
}
