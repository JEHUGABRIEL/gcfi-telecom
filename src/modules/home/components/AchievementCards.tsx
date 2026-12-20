import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { useInView } from 'motion/react';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import type { Achievement } from '@/shared/types';

type Props = {
  items: Achievement[];
  action: string;
  heading: ReactNode;
};

export default function AchievementCards({ items, action, heading }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const pauseUntil = useRef(0);
  const [active, setActive] = useState<string>();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const inView = useInView(viewport, { amount: 0.25 });
  const activeId = items.some(item => item.id === active) ? active : items[0]?.id;

  useEffect(() => {
    const row = viewport.current;
    if (!row || !inView || reduceMotion || hovered || focused || items.length < 2) return;

    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntil.current || document.hidden) return;

      if (getComputedStyle(row).scrollSnapType === 'none') {
        const next = (items.findIndex(item => item.id === activeId) + 1) % items.length;
        const card = row.children[next] as HTMLElement;
        setActive(items[next].id);
        if (next === 0 || card.offsetLeft < row.scrollLeft || card.offsetLeft + card.offsetWidth > row.scrollLeft + row.clientWidth) {
          row.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
        }
      } else if (row.scrollWidth > row.clientWidth + 2) {
        const next = Array.from(row.children).find(card => (card as HTMLElement).offsetLeft > row.scrollLeft + 2) as HTMLElement | undefined;
        const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
        row.scrollTo({ left: atEnd ? 0 : next?.offsetLeft ?? row.scrollWidth, behavior: 'smooth' });
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeId, focused, hovered, inView, items, reduceMotion]);

  function pauseAfterInteraction() {
    pauseUntil.current = Date.now() + 8000;
  }

  return (
    <>
      <div className="mb-12">{heading}</div>
      <div id="achievement-cards" ref={viewport} className="achievement-cards"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={event => {
          if (event.target.matches(':focus-visible')) setFocused(true);
        }}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
        onPointerDown={event => { if (event.pointerType !== 'mouse') pauseAfterInteraction(); }}
        onWheel={event => { if (event.deltaX !== 0) pauseAfterInteraction(); }}>
        {items.map(item => (
          <Link key={item.id} href={`/realisations/${item.id}`} data-active={item.id === activeId}
            onPointerMove={event => { if (event.pointerType === 'mouse' && item.id !== activeId) setActive(item.id); }}
            onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setActive(item.id); }}
            className="achievement-card group relative isolate flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-slate-950 p-4 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white sm:p-5">
            {item.image && <Image src={item.image} alt="" fill
              className="-z-20 object-cover"
              sizes="(min-width: 1024px) 65vw, (min-width: 768px) 50vw, 100vw" />}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950 via-slate-950/75 via-40% to-black/15" />
            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold">
              <Calendar aria-hidden="true" className="size-3.5 shrink-0" /> {item.year}
            </span>
            <div>
              <h3 className="text-lg font-bold leading-tight wrap-anywhere sm:text-xl">{item.title}</h3>
              <div className="achievement-card-details">
                <div className="min-h-0 overflow-hidden">
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-200">{item.description}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold group-hover:underline group-focus-visible:underline">
                    {action} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
