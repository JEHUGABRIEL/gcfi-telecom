'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useLang } from '@/shared/context/LanguageContext';

const buttonClass = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/40 bg-slate-950/80 text-white transition-colors hover:bg-[#C1272D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

interface CarouselControlsProps {
  carousel: { playing: boolean; toggle: () => void; step: (direction: number) => void };
  className?: string;
  pauseOnly?: boolean;
}

export default function CarouselControls({ carousel, className, pauseOnly }: CarouselControlsProps) {
  const { t } = useLang();

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={carousel.toggle} className={buttonClass}
          aria-label={carousel.playing ? t.common.carousel_pause : t.common.carousel_play}>
          {carousel.playing ? <Pause aria-hidden="true" className="h-4 w-4" /> : <Play aria-hidden="true" className="h-4 w-4" />}
        </button>
        {!pauseOnly && (
          <>
            <button type="button" onClick={() => carousel.step(-1)} className={buttonClass} aria-label={t.common.carousel_previous}>
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => carousel.step(1)} className={buttonClass} aria-label={t.common.carousel_next}>
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
