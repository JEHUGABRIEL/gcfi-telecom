'use client';

import BrushedTitle from '@/shared/components/ui/BrushedTitle';
import TrainingQuoteCTA from '@/modules/training/components/TrainingQuoteCTA';
import React from 'react';
import Image from 'next/image';
import TrainingCard from './TrainingCard';
import { motion, AnimatePresence } from 'motion/react';
import { useAutoCarousel } from '@/shared/hooks/useAutoCarousel';
import { GraduationCap, X, CheckCircle, Search, Filter, ArrowUpDown, ArrowRight } from 'lucide-react';
import Fuse from 'fuse.js';
import { Course } from '@/shared/types';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '@/shared/context/AuthContext';
import { useTrainings } from '@/shared/lib/queries';
import { useContact } from '@/shared/context/ContactContext';
import { useLang } from '@/shared/context/LanguageContext';
import CatalogStatus from '@/shared/components/ui/CatalogStatus';
import { trackEnroll } from '@/shared/lib/ga-events';

function getSortOptions(t: any) {
  return [
    { label: t.formation_page.sort_default, value: 'default' },
    { label: t.formation_page.sort_asc,   value: 'price-asc' },
    { label: t.formation_page.sort_desc,  value: 'price-desc' },
    { label: t.formation_page.sort_duration, value: 'duration' },
  ];
}

const TRAINING_SLIDE_SRCS = [
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&q=80&w=1600',
  'https://images.unsplash.com/photo-1516321497487-e288fb19713f?auto=format&fit=crop&q=80&w=1600',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=1600',
  'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=1600',
] as const;

const sortOptions = [
  { label: 'Par défaut',       value: 'default' },
  { label: 'Prix croissant',   value: 'price-asc' },
  { label: 'Prix décroissant', value: 'price-desc' },
  { label: 'Durée',            value: 'duration' },
];

export default function TrainingModule() {
  const { t, lang } = useLang();
  const { openContact: onContactOpen } = useContact();
  const { user, profile, requireAuth } = useAuth();

  const { data, isPending, isLoadingError, refetch } = useTrainings(lang);
  const courses: Course[] = data ?? [];
  const [selectedTag, setSelectedTag]   = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery]   = React.useState('');
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);
  const [sortBy, setSortBy]             = React.useState('default');

  const SLIDES = React.useMemo(() => {
    const s = (t.formation_page as any).slides;
    return TRAINING_SLIDE_SRCS.map((src, i) => ({
      src,
      tag: s[`tag${i + 1}`] as string,
      title: s[`title${i + 1}`] as string,
      sub: s[`sub${i + 1}`] as string,
    }));
  }, [t]);

  const heroCarousel = useAutoCarousel(SLIDES.length);
  const { index: heroSlide, reduceMotion } = heroCarousel;

  const allTags = React.useMemo(
    () => Array.from(new Set(courses.flatMap(c => c.tags || []))),
    [courses]
  );


  const fuse = React.useMemo(() => new Fuse(courses, {
    keys: ['title', 'description', 'category', 'tags'],
    threshold: 0.35,
    minMatchCharLength: 2,
  }), [courses]);

  const filteredCourses = React.useMemo(() => {
    let result = searchQuery.trim().length >= 2
      ? fuse.search(searchQuery).map(r => r.item)
      : [...courses];

    if (selectedTag) result = result.filter(c => c.tags?.includes(selectedTag));

    return result.sort((a, b) => {
      if (sortBy === 'price-asc')  return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'duration')   return (a.duration || '').localeCompare(b.duration || '');
      return 0;
    });
  }, [courses, searchQuery, selectedTag, sortBy, fuse]);

  const handleEnroll = (course: Course) => {
    requireAuth(() => {
      trackEnroll({
        id: course.id,
        title: course.title,
        price: course.price,
        category: course.category,
      });
      const userName = profile?.full_name || 'Client';
      const message = `${t.formation_page.enroll_intro} ${userName}. ${t.formation_page.enroll_want}\n\n- *${course.title}*\n- ${t.formation_page.enroll_price} ${course.price.toLocaleString()} FCFA\n\n${t.formation_page.enroll_thanks}`;
      window.open(`https://wa.me/23672727208?text=${encodeURIComponent(message)}`, '_blank');
    });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">

      {/* ── Hero slideshow ── */}
      <div className="relative grid min-h-[max(380px,52svh)] overflow-hidden bg-slate-950" {...heroCarousel.interactionProps}>

        <AnimatePresence mode="sync">
          <motion.div key={heroSlide}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.15, ease: "easeInOut" }} className="absolute inset-0">
            <Image src={SLIDES[heroSlide].src} alt={SLIDES[heroSlide].tag}
              fill className="object-cover" sizes="100vw" priority />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/80" />
        <div className="relative flex flex-col items-center justify-center px-4 py-10 text-center">
          <AnimatePresence mode="wait">
            <motion.div key={heroSlide}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduceMotion ? 0 : -12 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeInOut" }} className="flex flex-col items-center">
              <span className="inline-block px-4 py-1.5 bg-white/15 backdrop-blur-sm border border-white/20 rounded-full text-xs font-black uppercase tracking-widest text-white mb-4">
                {SLIDES[heroSlide].tag}
              </span>
              <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight max-w-3xl">
                <BrushedTitle title={SLIDES[heroSlide].title} />
              </h1>
              <p className="text-white/80 max-w-xl">{SLIDES[heroSlide].sub}</p>
            </motion.div>
          </AnimatePresence>
          <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduceMotion ? 0 : 0.5 }} className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#courses" className="flex items-center gap-2 px-6 py-3 bg-[#C1272D] text-white rounded-xl font-bold text-sm hover:bg-red-600 transition-all shadow-lg">
              {t.formation_page.hero_cta} <ArrowRight className="w-4 h-4" />
            </a>
            <button onClick={onContactOpen} className="flex items-center gap-2 px-6 py-3 bg-white/15 backdrop-blur-sm border border-white/20 text-white rounded-xl font-bold text-sm hover:bg-white/25 transition-all">
              {t.formation_page.hero_cta2}
            </button>
          </motion.div>
        </div>
      </div>

    <section id="courses" className="py-16 bg-white dark:bg-slate-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2"><BrushedTitle title={t.formation.title} /></h2>
            <p className="text-slate-500 dark:text-slate-400">{t.formation.subtitle}</p>
          </div>
          <button onClick={() => setIsFilterOpen(v => !v)}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors self-start md:self-auto">
            <Filter className="w-4 h-4" /> {t.formation_page.filter_btn}
            {(selectedTag || sortBy !== 'default') && (
              <span className="w-2 h-2 rounded-full bg-[#C1272D]" />
            )}
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder={t.formation_page.search_placeholder}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#C1272D] transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter panel */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-8">
              <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Thématique */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">{t.formation_page.filter_theme}</label>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setSelectedTag(null)}
                      className={cn("px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                        selectedTag === null ? "bg-[#C1272D] text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100")}>
                      {t.formation_page.filter_all}
                    </button>
                    {allTags.map(tag => (
                      <button key={tag} onClick={() => setSelectedTag(tag)}
                        className={cn("px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                          selectedTag === tag ? "bg-[#C1272D] text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100")}>
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Tri */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-3">{t.formation_page.filter_sort}</label>
                  <div className="flex flex-wrap gap-2">
                    {getSortOptions(t).map(opt => (
                      <button key={opt.value} onClick={() => setSortBy(opt.value)}
                        className={cn("px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all",
                          sortBy === opt.value ? "bg-[#C1272D] text-white" : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100")}>
                        <ArrowUpDown className="w-3 h-3" /> {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isPending ? (
          <CatalogStatus state="loading" />
        ) : isLoadingError ? (
          <CatalogStatus state="error" onRetry={() => { void refetch(); }} />
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-20">
            <GraduationCap className="w-16 h-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-bold">
              {courses.length === 0 ? t.formation_page.empty_title : t.formation_page.empty_filtered}
            </p>
            {courses.length === 0
              ? <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">{t.formation_page.empty_text}</p>
              : <button onClick={() => { setSearchQuery(''); setSelectedTag(null); setSortBy('default'); }}
                  className="mt-4 text-sm text-[#C1272D] font-bold hover:underline">
                  {t.formation_page.reset_filters}
                </button>
            }
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredCourses.map((course) => (
                <motion.div key={course.id} layout={!reduceMotion} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduceMotion ? { duration: 0 } : undefined}
                  className="min-w-0">
                  <TrainingCard
                    course={course}
                    placement="catalog"
                    action={{ href: `/formation/${course.id}`, label: t.formation_page.details_btn }}
                    enrollment={{ label: t.formation_page.enroll_btn, onClick: () => handleEnroll(course) }}
                    selectedTag={selectedTag}
                    onTagFilter={setSelectedTag}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <TrainingQuoteCTA className="mt-20" />
      </div>
    </section>
    </div>
  );
}
