import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, GraduationCap } from 'lucide-react';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import type { Course } from '@/shared/types';

type TrainingCardProps = {
  course: Course;
  action: { href: string; label: string };
} & (
  | { placement: 'featured' | 'similar' }
  | { placement: 'catalog'; enrollment: { label: string; onClick: () => void }; onTagFilter: (tag: string) => void; selectedTag: string | null }
);

export default function TrainingCard(props: TrainingCardProps) {
  const card = useRef<HTMLElement>(null);
  const inView = useInView(card, { amount: 0.25, once: true });
  const { action, course, placement } = props;
  const category = course.category || (placement === 'featured' ? 'Télécom' : '');
  const duration = course.duration || (placement === 'featured' ? '2 mois' : '');
  const discount = course.discount ?? 0;
  const price = discount > 0 ? Math.round(course.price * (1 - discount / 100)) : course.price;
  const image = course.image || '/team/gcfi-formation-salle.png';

  return (
    <article ref={card} data-in-view={inView} className="training-card relative isolate flex h-full min-h-[23rem] min-w-0 flex-col justify-between gap-12 overflow-hidden rounded-2xl bg-slate-950 p-5 text-white shadow-sm focus-within:ring-2 focus-within:ring-[#C1272D] sm:p-6">
      <Image src={image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
        className="-z-20 object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950 via-slate-950/85 via-50% to-black/20" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        {category && <span className="rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold wrap-anywhere">{category}</span>}
        {discount > 0 && <span className="ml-auto rounded-full bg-amber-300 px-3 py-1.5 text-xs font-bold text-slate-950">−{discount}%</span>}
      </div>
      <div className="space-y-3">
        {placement !== 'similar' && duration && (
          <p className="flex items-center gap-1.5 text-xs text-slate-200"><Clock aria-hidden="true" className="size-4 shrink-0" />{duration}</p>
        )}
        <h3 className="text-xl font-bold leading-tight wrap-anywhere sm:text-2xl">{course.title}</h3>
        {placement === 'catalog' && (
          <div className="flex flex-wrap gap-1.5">
            {course.tags?.map(tag => (
              <button key={tag} type="button" aria-pressed={props.selectedTag === tag} onClick={() => props.onTagFilter(tag)}
                className="max-w-full rounded-full border border-white/30 bg-black/40 px-2.5 py-1 text-xs font-semibold wrap-anywhere hover:bg-white hover:text-slate-950 aria-pressed:bg-white aria-pressed:text-slate-950">
                #{tag}
              </button>
            ))}
          </div>
        )}
        {placement !== 'similar' && <p className="line-clamp-2 text-sm leading-relaxed text-slate-200">{course.description}</p>}
        <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold">
          {price.toLocaleString()} FCFA
          {discount > 0 && <del className="text-sm font-normal text-slate-300">{course.price.toLocaleString()} FCFA</del>}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={action.href}
            className={placement === 'catalog'
              ? 'inline-flex items-center gap-2 py-2 text-sm font-semibold hover:underline'
              : 'inline-flex items-center gap-2 py-2 text-sm font-semibold after:absolute after:inset-0 hover:underline'}>
            {placement === 'featured' && <GraduationCap aria-hidden="true" className="size-4 shrink-0" />}
            {action.label} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
          {placement === 'catalog' && (
            <button type="button" onClick={props.enrollment.onClick}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C1272D] px-3 py-2 text-sm font-bold hover:bg-red-700">
              {props.enrollment.label}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
