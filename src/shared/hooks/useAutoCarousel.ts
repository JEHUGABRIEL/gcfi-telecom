'use client';

import { useEffect, useState, type FocusEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

export function useAutoCarousel(count: number, interval = 6500) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (reduceMotion || hovered || focused || count < 2) return;

    const timer = window.setInterval(() => setIndex(current => (current + 1) % count), interval);
    return () => window.clearInterval(timer);
  }, [count, interval, hovered, focused, reduceMotion]);

  return {
    index,
    reduceMotion,
    interactionProps: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: (event: FocusEvent<HTMLElement>) => {
        if (event.target.matches(':focus-visible')) setFocused(true);
      },
      onBlurCapture: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
  };
}
