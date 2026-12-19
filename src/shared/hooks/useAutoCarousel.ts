'use client';

import { useEffect, useState, type FocusEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

export function useAutoCarousel(count: number, interval = 5000) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [rotation, setRotation] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const playing = rotation ?? !reduceMotion;

  useEffect(() => {
    if (!playing || hovered || count < 2) return;

    const timer = window.setInterval(() => setIndex(current => (current + 1) % count), interval);
    return () => window.clearInterval(timer);
  }, [count, interval, hovered, playing]);

  return {
    index,
    playing,
    reduceMotion,
    goTo(next: number) {
      setRotation(false);
      setIndex(next);
    },
    step(direction: number) {
      setRotation(false);
      setIndex(current => (current + direction + count) % count);
    },
    toggle() {
      setRotation(!playing);
    },
    interactionProps: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: (event: FocusEvent<HTMLElement>) => {
        if (event.target.matches(':focus-visible') && !event.currentTarget.contains(event.relatedTarget)) {
          setRotation(false);
        }
      },
    },
  };
}
