'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useInView } from 'motion/react';
import CarouselControls from '@/shared/components/ui/CarouselControls';
import { useAutoCarousel } from '@/shared/hooks/useAutoCarousel';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import {
  Star, Award, ChevronLeft, ChevronRight, Calendar,
  ArrowRight, Network, Wifi, Globe, ShieldCheck, Zap, Radio,
  Target, Eye, Heart, Zap as ZapIcon, Users, CheckCircle,
  GraduationCap, ShoppingBag, Phone, Play, Gift, PartyPopper
} from 'lucide-react';
import { useTestimonials, useAchievements, usePartners, useTrainings, useProducts } from '@/shared/lib/queries';
import { cn } from '@/shared/lib/utils';
import { useLang, type Translations } from '@/shared/context/LanguageContext';
import { useContact } from '@/shared/context/ContactContext';
import type { Testimonial, Achievement, Partner, Course } from '@/shared/types';

const needsUnoptimized = (src: string | undefined | null) =>
  typeof src === 'string' && !src.includes('cloudinary') && !src.includes('unsplash');

/* ── Fallback structure (non-translated parts) ──────────────── */
const FALLBACK_TESTIMONIAL_BASE = [
  { id: '1', name: 'Jean-Pierre Ndombe',    avatar_url: 'https://i.pravatar.cc/150?u=jpn', rating: 5, status: 'approved' as const },
  { id: '2', name: 'Marie-Claire Touadera', avatar_url: 'https://i.pravatar.cc/150?u=mct', rating: 5, status: 'approved' as const },
  { id: '3', name: 'Sylvain Banga',         avatar_url: 'https://i.pravatar.cc/150?u=sb', rating: 5, status: 'approved' as const },
];
const FALLBACK_ACHIEVEMENT_BASE = [
  { id: '1', year: '2023', image: 'https://images.unsplash.com/photo-1551703599-6b3e8379aa8c?auto=format&fit=crop&q=80&w=800', gallery: [] as string[] },
  { id: '2', year: '2022', image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=800', gallery: [] as string[] },
  { id: '3', year: '2023', image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800', gallery: [] as string[] },
];

function buildFallbackTestimonials(t: Translations): Testimonial[] {
  const roles = t.home_page.testimonial_roles as unknown as string[];
  const contents = t.home_page.testimonial_contents as unknown as string[];
  return FALLBACK_TESTIMONIAL_BASE.map((b, i) => ({ ...b, role: roles[i] || '', content: contents[i] || '' }));
}
function buildFallbackAchievements(t: Translations): Achievement[] {
  const titles = t.home_page.achievement_titles as unknown as string[];
  const descs = t.home_page.achievement_descs as unknown as string[];
  return FALLBACK_ACHIEVEMENT_BASE.map((b, i) => ({ ...b, title: titles[i] || '', description: descs[i] || '' }));
}
const fallbackPartners: Partner[] = [
  { id: '1', name: 'Orange RCA',      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Orange_logo.svg/1200px-Orange_logo.svg.png' },
  { id: '2', name: 'Telecel',         logo: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/Telecel_Logo.png' },
  { id: '3', name: 'Banque Mondiale', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/World_Bank_logo.svg/1200px-World_Bank_logo.svg.png' },
  { id: '4', name: 'Huawei',          logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Huawei_Logo.svg/1200px-Huawei_Logo.svg.png' },
];

/* ── Données About (intégrées) ───────────────────────────────── */
const VALUE_ICONS = [
  { icon: Heart,       color: 'text-rose-500',    bg: 'bg-rose-50 dark:bg-rose-900/20' },
  { icon: ZapIcon,     color: 'text-amber-500',   bg: 'bg-amber-50 dark:bg-amber-900/20' },
  { icon: ShieldCheck, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  { icon: Users,       color: 'text-blue-500',    bg: 'bg-blue-50 dark:bg-blue-900/20' },
];

const TOP_SERVICE_ICONS = [Network, Wifi, Globe, ShieldCheck, Zap, Radio] as const;

/* ── Confettis (client‑side only) ────────────────────────────── */
const CONFETTI_COLORS = ['#C1272D', '#2563B0', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#FFFFFF'];

function seededRandom(seed: number, index: number) {
  const x = Math.sin(seed * 9301 + index * 49297) * 49297;
  return x - Math.floor(x);
}

function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return <>{children}</>;
}

function ConfettiParticle({ i, seed }: { i: number; seed: number }) {
  const color = CONFETTI_COLORS[Math.floor(seededRandom(seed, i) * CONFETTI_COLORS.length)];
  const size = seededRandom(seed, i + 100) * 8 + 4;
  const left = seededRandom(seed, i + 200) * 100;
  const duration = seededRandom(seed, i + 300) * 3 + 3;
  const delay = seededRandom(seed, i + 400) * 3;
  const rotation = seededRandom(seed, i + 500) * 360;
  const shape = Math.floor(seededRandom(seed, i + 600) * 3);
  const clipPath = shape === 2 ? { clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' } : {};
  const borderRadius = shape === 0 ? '50%' : shape === 1 ? '2px' : '0';

  return (
    <motion.div
      className="absolute pointer-events-none z-20"
      style={{ left: `${left}%`, top: -20 }}
      animate={{
        y: [0, window.innerHeight + 100],
        x: [0, seededRandom(seed, i + 700) * 80 - 40],
        rotate: [0, rotation * 2],
        opacity: [1, 0.4, 0],
      }}
      transition={{ duration, delay, repeat: Infinity, ease: 'linear' }}
    >
      <div style={{ width: size, height: size, backgroundColor: color, borderRadius, ...clipPath }} />
    </motion.div>
  );
}

function BirthdayConfetti({ heroSlide }: { heroSlide: number }) {
  const isBirthdaySlide = heroSlide >= 6;
  const seedRef = React.useRef(Math.floor(Math.random() * 100000));
  const reduceMotion = useReducedMotion();

  if (!isBirthdaySlide || reduceMotion) return null;

  return (
    <ClientOnly>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 30 }, (_, i) => (
          <ConfettiParticle key={i} i={i} seed={seedRef.current} />
        ))}
      </div>
    </ClientOnly>
  );
}

/* ── Section wrapper animée ─────────────────────────────────── */
const HOME_EASE = [0.22, 1, 0.36, 1] as const;

function FadeIn({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref    = React.useRef(null);
  const inView = useInView(ref, { once: true, margin: '-24px' });
  const reduceMotion = useReducedMotion();
  return (
    <motion.div ref={ref}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={inView || reduceMotion ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: reduceMotion ? 0 : 0.42, delay: reduceMotion ? 0 : delay, ease: HOME_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ── Slider cartes : nb d'éléments visibles selon l'écran ────── */
const CARD_SLIDER_BREAKPOINTS = [
  { minWidth: 1024, perView: 3 }, // desktop
  { minWidth: 768,  perView: 2 }, // tablette
];
function useResponsivePerView(): number {
  // 1 carte par défaut (mobile + rendu SSR) pour éviter tout mismatch d'hydratation
  const [perView, setPerView] = React.useState(1);
  React.useEffect(() => {
    const mqls = CARD_SLIDER_BREAKPOINTS.map(b => window.matchMedia(`(min-width: ${b.minWidth}px)`));
    const update = () => {
      const matched = CARD_SLIDER_BREAKPOINTS.find((_, i) => mqls[i].matches);
      setPerView(matched?.perView ?? 1);
    };
    update();
    mqls.forEach(m => m.addEventListener('change', update));
    return () => mqls.forEach(m => m.removeEventListener('change', update));
  }, []);
  return perView;
}

// Fenêtre glissante : toujours `perView` éléments visibles, on avance d'un élément
function useCardSlider(itemCount: number) {
  const perView       = useResponsivePerView();
  const [start, setStart] = React.useState(0);
  const viewportRef   = React.useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = React.useState(0);

  // Mesure la largeur du viewport pour un défilement précis en pixels
  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => setViewportWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxStart       = Math.max(0, itemCount - perView);
  const safeStart      = Math.min(start, maxStart);
  const hasOverflow    = itemCount > perView;
  const positionCount  = maxStart + 1;
  const next = () => setStart(s => (Math.min(s, maxStart) + 1) % positionCount);
  const prev = () => setStart(s => (Math.min(s, maxStart) - 1 + positionCount) % positionCount);

  return { perView, start: safeStart, setStart, next, prev, viewportRef, viewportWidth, hasOverflow, positionCount };
}

/* ── Images hero slideshow ───────────────────────────────────── */
const HERO_BASE = [
  { src: '/team/gcfi-formation-salle.png', alt: 'Salle de formation GCFI',    card: { icon: GraduationCap, label: 'Formation Professionnelle', desc: 'Certifications réseaux & cybersécurité' } },
  { src: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=1600', alt: 'Infrastructure réseau datacenter', card: { icon: Network,     label: 'Réseaux LAN/WAN',    desc: 'Infrastructure réseau enterprise robuste' } },
  { src: 'https://images.unsplash.com/photo-1551703599-6b3e8379aa8c?auto=format&fit=crop&q=80&w=1600', alt: 'Déploiement fibre optique',         card: { icon: Zap,         label: 'Fibre Optique',        desc: "Jusqu'à 10 Gbps, fiabilité maximale" } },
  { src: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=1600', alt: 'Salle serveurs',                   card: { icon: ShieldCheck, label: 'Cybersécurité',       desc: 'Audit, protection et monitoring 24/7' } },
  { src: 'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?auto=format&fit=crop&q=80&w=1600', alt: 'Technicien réseau',              card: { icon: Radio,       label: 'Liaisons Hertziennes', desc: 'P2P Ubiquiti, Mikrotik, TP-Link' } },
  { src: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&q=80&w=1600', alt: 'Formation professionnelle',        card: { icon: GraduationCap, label: 'Formation Pro',       desc: 'Certifications Mikrotik, VPN, ISP Core' } },
  { src: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&q=80&w=1600', alt: 'Anniversaire GCFI - Gâteau',       card: { icon: Gift,        label: 'Anniv. 9 Ans',       desc: 'GCFI fête ses 9 années d\'excellence' } },
  { src: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&q=80&w=1600', alt: 'Anniversaire GCFI - Fête',        card: { icon: PartyPopper, label: 'Offre Anniversaire', desc: 'Profitez de -20% sur nos services' } },
];

const TRAINING_PROMO_IMAGES = [
  {
    src: '/promo_practicing_training/training-practical-01.png',
    alt: 'Formation pratique GCFI Telecom',
    copy: {
      fr: {
        badge: 'Formation pratique',
        title: 'Apprenez en pratiquant avec les experts GCFI',
        text: 'Des ateliers concrets pour maîtriser les réseaux, les équipements et les outils télécoms.',
      },
      en: {
        badge: 'Practical training',
        title: 'Learn by doing with GCFI experts',
        text: 'Hands-on workshops to master networks, equipment, and telecom tools.',
      },
    },
  },
  {
    src: '/promo_practicing_training/training-practical-02.png',
    alt: 'Étudiants en formation pratique GCFI',
    copy: {
      fr: {
        badge: 'Nouvelle rentrée',
        title: 'Rejoignez la prochaine rentrée des formations GCFI',
        text: 'Formez-vous dans un environnement professionnel, encadré par des formateurs de terrain.',
      },
      en: {
        badge: 'New intake',
        title: 'Join the next GCFI training intake',
        text: 'Train in a professional environment guided by experienced field instructors.',
      },
    },
  },
  {
    src: '/promo_practicing_training/training-practical-03.png',
    alt: 'Formation technique GCFI Telecom',
    copy: {
      fr: {
        badge: 'Compétences terrain',
        title: 'Transformez la théorie en compétences opérationnelles',
        text: 'Progressez grâce à des exercices pratiques conçus pour les réalités du métier.',
      },
      en: {
        badge: 'Field skills',
        title: 'Turn theory into practical skills',
        text: 'Build confidence through practical exercises designed for real-world work.',
      },
    },
  },
  {
    src: '/promo_practicing_training/training-practical-04.png',
    alt: 'Nouvelle rentrée des formations GCFI',
    copy: {
      fr: {
        badge: 'GCFI Telecom',
        title: 'Bientôt, nous reprenons avec les formations pratiques',
        text: 'Préparez votre avenir dans les télécoms, les réseaux et la cybersécurité.',
      },
      en: {
        badge: 'GCFI Telecom',
        title: 'Practical training programs are coming back soon',
        text: 'Prepare your future in telecoms, networking, and cybersecurity.',
      },
    },
  },
];

/* ══════════════════════════════════════════════════════════════ */
export default function HomeView() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const imageTransition = { duration: reduceMotion ? 0 : 0.55, ease: HOME_EASE };
  const contentTransition = { duration: reduceMotion ? 0 : 0.24, ease: HOME_EASE };
  const sliderTransition = { duration: reduceMotion ? 0 : 0.42, ease: HOME_EASE };
  const { openContact } = useContact();
  const { t, lang } = useLang();
  const fallbackTestimonials = React.useMemo(() => buildFallbackTestimonials(t), [t]);
  const fallbackAchievements = React.useMemo(() => buildFallbackAchievements(t), [t]);
  const { data: testimonials = fallbackTestimonials } = useTestimonials(lang) as { data: Testimonial[] };
  const { data: achievements = fallbackAchievements } = useAchievements(lang) as { data: Achievement[] };
  const { data: partners     = fallbackPartners }     = usePartners(lang)     as { data: Partner[] };
  const { data: trainings    = [] }                   = useTrainings(lang);
  const { data: products     = [] }                   = useProducts(lang);

  const heroCarousel = useAutoCarousel(HERO_BASE.length);
  const birthdayCarousel = useAutoCarousel(3, 4000);
  const trainingPromoCarousel = useAutoCarousel(TRAINING_PROMO_IMAGES.length);
  const missionCarousel = useAutoCarousel(2, 3500);
  const { index: heroSlide } = heroCarousel;
  const { index: carouselIndex } = birthdayCarousel;
  const { index: trainingPromoIndex } = trainingPromoCarousel;
  const { index: mvIndex } = missionCarousel;
  const achievementsSlider = useCardSlider(achievements.length);
  const testimonialsSlider = useCardSlider(testimonials.length);

  const VALUES = React.useMemo(() =>
    (t.about_page.values as unknown as {title:string;text:string}[]).map((v, i) => ({ ...v, ...VALUE_ICONS[i] })),
    [t]
  );

  // Slides dynamiques avec traductions
  const HERO_IMAGES = React.useMemo(() =>
    HERO_BASE.map((base, i) => ({
      ...base,
      tag: t.home_hero.slides[i].tag,
      title: t.home_hero.slides[i].title,
      sub: t.home_hero.slides[i].sub,
      card: {
        ...base.card,
        label: (t.home_hero.card_labels as unknown as string[])[i],
        desc: (t.home_hero.card_descs as unknown as string[])[i],
      },
    })),
    [t]
  );

  // Préchargement de l'image suivante du carrousel pour éliminer le temps de chargement
  const BIRTHDAY_IMAGES = React.useMemo(() => [
    '/9e_anniv/gcfi-anniversary-02.png',
    '/9e_anniv/gcfi-anniversary-03.png',
    '/9e_anniv/gcfi-anniversary-01.png',
  ], []);

  React.useEffect(() => {
    const nextIndex = (carouselIndex + 1) % 3;
    const img = new window.Image();
    img.src = BIRTHDAY_IMAGES[nextIndex];
  }, [carouselIndex, BIRTHDAY_IMAGES]);

  const featuredTrainings = trainings.slice(0, 3);
  const featuredProducts  = products.slice(0, 4);
  const trainingPromoCopy = TRAINING_PROMO_IMAGES[trainingPromoIndex].copy[lang];


  return (
    <div className="bg-white dark:bg-slate-900 overflow-x-hidden">

      {/* ══ 1. HERO ══════════════════════════════════════════════ */}
      <section className="relative min-h-[74vh] flex items-center pt-17 overflow-hidden" {...heroCarousel.interactionProps}>
        <CarouselControls carousel={heroCarousel} className="absolute right-4 top-4 z-30 sm:right-6" />

        {/* ── Slideshow background ── */}
        <div className="absolute inset-0">
          <AnimatePresence mode="sync">
            <motion.div
              key={heroSlide}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={imageTransition}
              className="absolute inset-0"
            >
              <Image
                src={HERO_IMAGES[heroSlide].src}
                alt={HERO_IMAGES[heroSlide].alt}
                fill
                className="object-cover object-center"
                sizes="100vw"
                priority
                unoptimized={HERO_IMAGES[heroSlide].src.startsWith('/')}
              />
            </motion.div>
          </AnimatePresence>
          {/* Overlay sombre gradient pour lisibilité du texte */}
          <div className="absolute inset-0 bg-linear-to-r from-slate-900/85 via-slate-900/60 to-slate-900/20" />
          <div className="absolute inset-0 bg-linear-to-t from-slate-900/50 via-transparent to-transparent" />
        </div>

        {/* 🎉 Confettis sur les slides d'anniversaire */}
        <BirthdayConfetti heroSlide={heroSlide} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 relative w-full z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* Left */}
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={heroSlide}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={contentTransition}>

                  <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/15 backdrop-blur-sm text-white border border-white/20 rounded-full text-xs font-black uppercase tracking-widest mb-5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C1272D]" />
                    {HERO_IMAGES[heroSlide].tag}
                  </span>

                  <h1 className="text-4xl md:text-5xl xl:text-6xl font-black text-white leading-[1.08] tracking-tight mb-5">
                    {HERO_IMAGES[heroSlide].title.includes('Centrafrique') ? (
                      <>
                        Connecter la{' '}
                        <span className="relative">
                          <span className="text-[#ff4d4d]">Centrafrique</span>
                          <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 10" fill="none" preserveAspectRatio="none">
                            <path d="M0 8 Q75 2 150 6 Q225 10 300 4" stroke="#ff4d4d" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7"/>
                          </svg>
                        </span>{' '}
                        au monde numérique
                      </>
                    ) : (
                      HERO_IMAGES[heroSlide].title
                    )}
                  </h1>

                  <p className="text-base md:text-lg text-white/80 leading-relaxed mb-8 max-w-lg">
                    {HERO_IMAGES[heroSlide].sub}
                  </p>
                </motion.div>
              </AnimatePresence>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={contentTransition}
                className="flex flex-wrap gap-4"
              >
                <button onClick={() => router.push('/services')}
                  className="flex items-center gap-2.5 px-7 py-3.5 bg-[#C1272D] text-white rounded-2xl font-bold text-sm hover:bg-red-600 transition-[background-color,border-color,box-shadow] duration-200 shadow-lg shadow-red-500/30 hover:shadow-xl">
                  {t.hero.cta_services} <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => router.push('/formation')}
                  className="flex items-center gap-2.5 px-7 py-3.5 bg-white/15 backdrop-blur-sm text-white border border-white/30 rounded-2xl font-bold text-sm hover:bg-white/25 transition-colors duration-200">
                  <GraduationCap className="w-4 h-4" /> {t.hero.cta_formations}
                </button>
              </motion.div>
            </div>

            {/* Right — single card that changes with each slide */}
            <div className="hidden lg:flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={heroSlide}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={contentTransition}
                  onClick={() => router.push('/services')}
                  className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-8 cursor-pointer w-full max-w-sm hover:bg-white/15 transition-colors duration-200 group"
                >
                  <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-[#C1272D] transition-colors">
                    {React.createElement(HERO_IMAGES[heroSlide].card.icon, {
                      className: 'w-7 h-7 text-white'
                    })}
                  </div>
                  <p className="text-white font-black text-2xl mb-3">{HERO_IMAGES[heroSlide].card.label}</p>
                  <p className="text-white/70 text-sm leading-relaxed mb-5">{HERO_IMAGES[heroSlide].card.desc}</p>
                  <span className="flex items-center gap-2 text-xs font-black text-white/60 uppercase tracking-widest group-hover:text-white transition-colors">
                    {t.hero.card_more} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2. PROMOTION FORMATIONS PRATIQUES ═══════════════════ */}
      <section className="px-4 py-10 bg-slate-50 dark:bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="training-promo-carousel relative isolate h-[28rem] md:h-[36rem] overflow-hidden rounded-3xl bg-slate-950 shadow-2xl border border-slate-200 dark:border-slate-700" {...trainingPromoCarousel.interactionProps}>
            <CarouselControls carousel={trainingPromoCarousel} pauseOnly className="absolute right-4 top-4 z-20" />
            <AnimatePresence mode="sync">
              <motion.div
                key={trainingPromoIndex}
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={imageTransition}
                className="absolute inset-0"
              >
                <Image
                  src={TRAINING_PROMO_IMAGES[trainingPromoIndex].src}
                  alt={TRAINING_PROMO_IMAGES[trainingPromoIndex].alt}
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1280px) 100vw, 1280px"
                  unoptimized
                  priority={trainingPromoIndex === 0}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
              </motion.div>
            </AnimatePresence>

            <div className="absolute inset-x-0 bottom-0 z-10 p-6 md:p-10">
              <p className="mb-2 text-xs font-black uppercase tracking-[0.25em] text-white/70">
                {trainingPromoCopy.badge}
              </p>
              <h2 className="max-w-2xl text-2xl md:text-4xl font-black leading-tight text-white drop-shadow-lg">
                {trainingPromoCopy.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm md:text-base leading-relaxed text-white/80">
                {trainingPromoCopy.text}
              </p>
              <button
                onClick={openContact}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C1272D] px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-red-700"
              >
                {t.home_page.training_promo_cta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => trainingPromoCarousel.step(-1)}
              aria-label={t.home_page.training_promo_previous}
              className="absolute left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/40 text-white backdrop-blur-sm transition-colors hover:bg-[#C1272D]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => trainingPromoCarousel.step(1)}
              aria-label={t.home_page.training_promo_next}
              className="absolute right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/40 text-white backdrop-blur-sm transition-colors hover:bg-[#C1272D]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-5 right-6 z-20 flex gap-2 md:right-10">
              {TRAINING_PROMO_IMAGES.map((image, index) => (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => trainingPromoCarousel.goTo(index)}
                  aria-label={`${t.home_page.training_promo_slide} ${index + 1}`}
                  aria-current={index === trainingPromoIndex ? 'true' : undefined}
                  className={cn(
                    'h-2 rounded-full motion-safe:transition-[width,background-color] duration-200',
                    index === trainingPromoIndex ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 3. QUI SOMMES-NOUS ══════════════════════════════════ */}
      <section className="py-16 px-4 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <FadeIn>
              <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-4">{t.home_page.section2_tag}</span>
              <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-6 leading-tight">
                {t.home_page.section2_title}
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                {t.home_page.section2_text1}
              </p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
                {t.home_page.section2_text2}
              </p>
              <div className="flex flex-wrap gap-2 mb-8">
                {(t.home_page.tech_tags as unknown as string[]).map((tag: string) => (
                  <span key={tag} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-xs font-bold text-slate-700 dark:text-slate-300">{tag}</span>
                ))}
              </div>
              <div className="flex gap-4">
                <button onClick={openContact}
                  className="flex items-center gap-2 px-6 py-3 bg-[#C1272D] text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-colors duration-200">
                  {t.home_page.section2_cta1} <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => router.push('/services')}
                  className="flex items-center gap-2 px-6 py-3 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200">
                  {t.home_page.section2_cta2}
                </button>
              </div>
            </FadeIn>

            <div className="relative pb-14">
              {/* Carte anniversaire */}
              <FadeIn>
                <div className="relative h-[26rem] rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700 group" {...birthdayCarousel.interactionProps}>
                  <CarouselControls carousel={birthdayCarousel} className="absolute right-4 top-4 z-20" />
                  {/* Images du carrousel */}
                  <AnimatePresence mode="sync">
                    <motion.div
                      key={carouselIndex}
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={imageTransition}
                      className="absolute inset-0"
                    >
                      <Image
                        src={BIRTHDAY_IMAGES[carouselIndex]}
                        alt={[
                          '9e anniversaire GCFI',
                          '9e anniversaire GCFI - célébration',
                          '9e anniversaire GCFI - reconnaissance',
                        ][carouselIndex]}
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        unoptimized
                        priority
                      />
                      {/* Overlay gradient plus prononcé pour lisibilité */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
                    </motion.div>
                  </AnimatePresence>

                  {/* Texte overlay — badge + titre qui changent avec chaque image */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 p-8">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`text-${carouselIndex}`}
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={contentTransition}
                      >
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-[#C1272D] to-[#2563B0] text-white text-xs font-bold rounded-full mb-3 shadow-lg">
                          <PartyPopper className="w-3.5 h-3.5" />{' '}
                          {(t.home_page.birthday_section.carousel_badges as unknown as string[])[carouselIndex]}
                        </span>
                        <h3 className="text-2xl md:text-3xl font-black text-white leading-tight max-w-lg drop-shadow-lg">
                          {(t.home_page.birthday_section.carousel_titles as unknown as string[])[carouselIndex]}
                        </h3>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </FadeIn>

              {/* Carte Mission / Vision flottante, superposée à la carte anniversaire */}
              <div className="absolute -bottom-10 right-6 z-20 w-[72%] sm:w-64" {...missionCarousel.interactionProps}>
                <CarouselControls carousel={missionCarousel} className="absolute right-3 top-3 z-10" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mvIndex}
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={contentTransition}
                    className={cn('rounded-2xl p-6 text-white shadow-2xl', mvIndex === 0 ? 'bg-[#C1272D]' : 'bg-slate-900 dark:bg-slate-700')}
                  >
                    {mvIndex === 0
                      ? <Target className="w-6 h-6 mb-3 opacity-80" />
                      : <Eye className="w-6 h-6 mb-3 opacity-80" />}
                    <h3 className="font-black mb-2">{mvIndex === 0 ? t.home_page.mission_title : t.home_page.vision_title}</h3>
                    <p className="text-xs text-white/80 leading-relaxed">{mvIndex === 0 ? t.home_page.mission_text : t.home_page.vision_text}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 4. PILIERS ══════════════════════════════════════════ */}
      <section className="py-16 px-4 bg-slate-50 dark:bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="text-center mb-16">
            <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-3">{t.home_page.section3_tag}</span>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white">{t.home_page.section3_title}</h2>
          </FadeIn>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                path: '/services', emoji: '🌐',
                title: t.home_page.pillar1_title,
                desc: t.home_page.pillar1_desc,
                cta: t.home_page.pillar1_cta,
                features: t.home_page.pillar1_features as unknown as string[],
                bg: 'from-red-50 to-orange-50 dark:from-red-900/10 dark:to-orange-900/10',
                accent: '#C1272D',
              },
              {
                path: '/formation', emoji: '🎓',
                title: t.home_page.pillar2_title,
                desc: t.home_page.pillar2_desc,
                cta: t.home_page.pillar2_cta,
                features: t.home_page.pillar2_features as unknown as string[],
                bg: 'from-blue-50 to-sky-50 dark:from-blue-900/10 dark:to-sky-900/10',
                accent: '#2563EB',
              },
              {
                path: '/boutique', emoji: '🛍️',
                title: t.home_page.pillar3_title,
                desc: t.home_page.pillar3_desc,
                cta: t.home_page.pillar3_cta,
                features: t.home_page.pillar3_features as unknown as string[],
                bg: 'from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10',
                accent: '#059669',
              },
            ].map((item, i) => (
              <FadeIn key={item.path} delay={i * 0.035}>
                <div onClick={() => router.push(item.path)}
                  className={cn(
                    'relative bg-linear-to-br rounded-3xl p-8 border border-slate-100 dark:border-slate-700 cursor-pointer group overflow-hidden h-full flex flex-col',
                    item.bg
                  )}>
                  <div className="text-4xl mb-5">{item.emoji}</div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3">{item.title}</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">{item.desc}</p>
                  <ul className="space-y-2 mb-8 flex-1">
                    {item.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle className="w-4 h-4 shrink-0" style={{ color: item.accent }} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <span className="flex items-center gap-2 text-sm font-bold mt-auto" style={{ color: item.accent }}>
                    {item.cta} <ArrowRight className="w-4 h-4 motion-safe:group-hover:translate-x-0.5 motion-safe:transition-transform motion-safe:duration-200" />
                  </span>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ NOS PRODUITS POPULAIRES ═══════════════════════════════ */}
      {featuredProducts.length > 0 && (
        <section className="py-12 px-4 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto">
            <FadeIn className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-3">{t.home_page.products_tag}</span>
                <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white">{t.home_page.products_title}</h2>
              </div>
              <Link href="/boutique" className="flex items-center gap-2 text-sm font-bold text-[#C1272D] transition-colors duration-200 shrink-0">
                {t.home_page.products_link} <ArrowRight className="w-4 h-4" />
              </Link>
            </FadeIn>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product, i) => (
                <FadeIn key={product.id} delay={i * 0.035}>
                  <div onClick={() => router.push(`/boutique/${product.id}`)}
                    className="group bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-700 hover:shadow-2xl transition-[background-color,border-color,box-shadow] duration-200 shadow-sm cursor-pointer h-full flex flex-col">
                    <div className="relative h-44 overflow-hidden">
                      <Image src={product.image} alt={product.name} fill
                        className="object-cover motion-safe:group-hover:scale-[1.035] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        unoptimized={needsUnoptimized(product.image)} />
                      {(product.discount ?? 0) > 0 && (
                        <span className="absolute top-3 left-3 bg-[#C1272D] text-white text-[10px] font-black px-2 py-1 rounded-full shadow">
                          -{product.discount}%
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#C1272D] mb-1">{product.category}</p>
                      <h3 className="font-bold text-slate-900 dark:text-white mb-3 group-hover:text-[#C1272D] transition-colors line-clamp-2">{product.name}</h3>
                      <div className="mt-auto flex items-baseline gap-2 flex-wrap">
                        {(product.discount ?? 0) > 0 ? (
                          <>
                            <p className="text-lg font-black text-[#C1272D]">
                              {Math.round(product.price * (1 - (product.discount ?? 0) / 100)).toLocaleString()}
                              <span className="text-xs font-bold ml-1">FCFA</span>
                            </p>
                            <p className="text-xs text-slate-400 line-through">{product.price.toLocaleString()}</p>
                          </>
                        ) : (
                          <p className="text-lg font-black text-[#C1272D]">
                            {product.price.toLocaleString()} <span className="text-xs font-bold">FCFA</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); router.push(`/boutique/${product.id}`); }}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C1272D] px-4 py-3 text-xs font-black uppercase tracking-widest text-white transition-colors duration-200 hover:bg-red-700"
                      >
                        <ShoppingBag className="w-4 h-4" /> {t.home_page.products_order_cta}
                      </button>
                    </div>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ 5. SERVICES GRID (6 services) ═══════════════════════ */}
      <section className="py-12 px-4 bg-slate-50 dark:bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-2">{t.home_page.section4_tag}</span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{t.home_page.section4_title}</h2>
            </div>
            <Link href="/services" className="hidden md:flex items-center gap-2 text-sm font-bold text-[#C1272D] transition-colors duration-200">
              {t.home_page.section4_link} <ArrowRight className="w-4 h-4" />
            </Link>
          </FadeIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TOP_SERVICE_ICONS.map((Icon, i) => (
              <FadeIn key={i} delay={i * 0.035}>
                <div onClick={() => router.push('/services')}
                  className="bg-white dark:bg-slate-800 rounded-3xl p-7 border border-slate-100 dark:border-slate-700 hover:shadow-xl hover:border-[#C1272D]/20 transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer group flex flex-col">
                  <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-[#C1272D] transition-colors">
                    <Icon className="w-6 h-6 text-[#C1272D] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white text-lg mb-2 group-hover:text-[#C1272D] transition-colors">{(t.home_page.top_service_labels as unknown as string[])[i]}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{(t.home_page.top_service_descs as unknown as string[])[i]}</p>
                  <span className="flex items-center gap-1 text-xs font-bold text-[#C1272D] opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    {t.home_page.section4_learn_more} <ArrowRight className="w-3 h-3" />
                  </span>
                  <a
                    href="tel:+23672727208"
                    onClick={e => e.stopPropagation()}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C1272D] px-4 py-3 text-xs font-black uppercase tracking-widest text-white transition-colors duration-200 hover:bg-red-700"
                  >
                    <Phone className="w-4 h-4" /> {t.home_page.expertise_call_cta}
                  </a>
                </div>
              </FadeIn>
            ))}
          </div>
          <div className="mt-8 text-center md:hidden">
            <Link href="/services" className="inline-flex items-center gap-2 text-sm font-bold text-[#C1272D]">
              {t.home_page.section4_mobile_link} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ══ 6. FORMATIONS EN VEDETTE ════════════════════════════ */}
      {featuredTrainings.length > 0 && (
        <section className="py-16 px-4 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto">
            <FadeIn className="flex items-end justify-between mb-12">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-2">{t.home_page.section5_tag}</span>
                <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{t.home_page.section5_title}</h2>
              </div>
              <Link href="/formation" className="hidden md:flex items-center gap-2 text-sm font-bold text-[#C1272D] transition-colors duration-200">
                {t.home_page.section5_link} <ArrowRight className="w-4 h-4" />
              </Link>
            </FadeIn>
            <div className="grid md:grid-cols-3 gap-6">
              {featuredTrainings.map((course: Course, i) => (
                <FadeIn key={course.id} delay={i * 0.035}>
                  <div onClick={() => router.push('/formation#courses')}
                    className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-700 hover:shadow-xl transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer group h-full flex flex-col">
                    <div className="relative h-44 overflow-hidden">
                      <Image src={course.image || 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&q=80&w=600'}
                        alt={course.title} fill className="object-cover motion-safe:group-hover:scale-[1.035] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out" sizes="33vw" />
                      <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                      <span className="absolute bottom-3 left-3 bg-[#C1272D] text-white text-[10px] font-black px-2.5 py-1 rounded-full">
                        {course.category || 'Télécom'}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-bold text-slate-900 dark:text-white mb-2 line-clamp-2">{course.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">{course.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-black text-[#C1272D]">{course.price?.toLocaleString()} <span className="text-xs">FCFA</span></span>
                        <span className="text-xs text-slate-400">{course.duration || '2 mois'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); router.push('/formation#courses'); }}
                        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C1272D] px-4 py-3 text-xs font-black uppercase tracking-widest text-white transition-colors duration-200 hover:bg-red-700"
                      >
                        <GraduationCap className="w-4 h-4" /> {t.home_page.training_enroll_cta}
                      </button>
                    </div>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ 7. RÉALISATIONS ═════════════════════════════════════ */}
      <section id="realisations" className="py-16 px-4 bg-slate-50 dark:bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-2">{t.home_page.section6_tag}</span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{t.home_page.section6_title}</h2>
            </div>
            {achievementsSlider.hasOverflow ? (
              <div className="flex gap-2">
                <button
                  onClick={achievementsSlider.prev}
                  className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-[#C1272D] hover:border-[#C1272D] hover:text-white transition-colors duration-200"
                  aria-label="Réalisations précédentes"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={achievementsSlider.next}
                  className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-[#C1272D] hover:border-[#C1272D] hover:text-white transition-colors duration-200"
                  aria-label="Réalisations suivantes"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Award className="w-10 h-10 text-[#C1272D] opacity-20" />
            )}
          </FadeIn>
          <FadeIn>
            <div ref={achievementsSlider.viewportRef} className="overflow-hidden -mx-3">
              <motion.div
                className="flex"
                animate={{ x: achievementsSlider.viewportWidth ? -achievementsSlider.start * (achievementsSlider.viewportWidth / achievementsSlider.perView) : 0 }}
                transition={sliderTransition}
              >
                {achievements.map(item => (
                  <div key={item.id} className="w-full md:w-1/2 lg:w-1/3 shrink-0 px-3">
                    <button
                      type="button"
                      onClick={() => router.push(`/realisations/${item.id}`)}
                      aria-label={`${t.home_page.section6_view} — ${item.title}`}
                      className="group relative isolate flex min-h-[23rem] h-full w-full flex-col justify-between gap-16 overflow-hidden rounded-2xl bg-slate-950 p-5 text-left text-white shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white sm:p-6"
                    >
                      <Image src={item.image} alt={item.title} fill
                        className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.035]"
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" />
                      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950 via-slate-950/85 via-50% to-transparent to-90%" />
                      <span className="inline-flex self-end items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
                        <Calendar aria-hidden="true" className="h-3.5 w-3.5" /> {item.year}
                      </span>
                      <div>
                        <h3 className="text-xl font-bold leading-tight sm:text-2xl">{item.title}</h3>
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-200">{item.description}</p>
                        <span className="mt-4 inline-flex items-center gap-3 text-sm font-semibold">
                          {t.home_page.section6_view}
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-slate-950/40 transition-colors group-hover:border-[#C1272D] group-hover:bg-[#C1272D] group-focus-visible:border-[#C1272D] group-focus-visible:bg-[#C1272D]">
                            <ArrowRight aria-hidden="true" className="h-4 w-4" />
                          </span>
                        </span>
                      </div>
                    </button>
                  </div>
                ))}
              </motion.div>
            </div>
          </FadeIn>
          {achievementsSlider.hasOverflow && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: achievementsSlider.positionCount }).map((_, i) => (
                <button key={i}
                  onClick={() => achievementsSlider.setStart(i)}
                  aria-label={`Aller à la réalisation ${i + 1}`}
                  className={cn('h-2 rounded-full motion-safe:transition-[width,background-color] duration-200',
                    i === achievementsSlider.start ? 'w-6 bg-[#C1272D]' : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600')} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ══ 8. VALEURS ══════════════════════════════════════════ */}
      <section className="py-14 px-4 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="text-center mb-14">
            <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-3">{t.home_page.section7_tag}</span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{t.home_page.section7_title}</h2>
          </FadeIn>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {VALUES.map((v, i) => (
              <FadeIn key={v.title} delay={i * 0.035}>
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-7 border border-slate-100 dark:border-slate-700 hover:shadow-lg transition-[background-color,border-color,box-shadow] duration-200">
                  <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center mb-5', v.bg)}>
                    <v.icon className={cn('w-6 h-6', v.color)} />
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white text-lg mb-3">{v.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{v.text}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 9. ILS NOUS FONT CONFIANCE ══════════════════════════ */}
      <section className="py-10 px-4 bg-slate-50 dark:bg-slate-800/30 border-y border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-10">{t.home_page.section9_tag}</p>
          <div className="overflow-hidden">
            <motion.div
              animate={reduceMotion ? { x: '0%' } : { x: ['0%', '-50%'] }}
              transition={reduceMotion ? { duration: 0 } : { duration: 30, ease: 'linear', repeat: Infinity }}
              className={cn('flex gap-16 px-8 items-center', reduceMotion ? 'flex-wrap justify-center' : 'w-fit')}>
              {(reduceMotion ? partners : [...partners, ...partners]).map((p, idx) => (
                <div key={`trust-${p.id}-${idx}`} className="flex items-center gap-3 opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-[filter,opacity] duration-200 shrink-0">
                  <Image src={p.logo} alt={p.name} width={0} height={0} sizes="120px"
                    className="h-8 w-auto object-contain dark:invert dark:brightness-200" style={{ width: 'auto' }} />
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══ 10. TÉMOIGNAGES ══════════════════════════════════════ */}
      <section className="py-16 px-4 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#C1272D] block mb-2">{t.home_page.section10_tag}</span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{t.home_page.section10_title}</h2>
            </div>
            {testimonialsSlider.hasOverflow ? (
              <div className="flex gap-2">
                <button
                  onClick={testimonialsSlider.prev}
                  className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-[#C1272D] hover:border-[#C1272D] hover:text-white transition-colors duration-200"
                  aria-label="Avis précédent"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={testimonialsSlider.next}
                  className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-[#C1272D] hover:border-[#C1272D] hover:text-white transition-colors duration-200"
                  aria-label="Avis suivant"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            ) : null}
          </FadeIn>
          <FadeIn>
            <div ref={testimonialsSlider.viewportRef} className="overflow-hidden -mx-3">
              <motion.div
                className="flex"
                animate={{ x: testimonialsSlider.viewportWidth ? -testimonialsSlider.start * (testimonialsSlider.viewportWidth / testimonialsSlider.perView) : 0 }}
                transition={sliderTransition}
              >
                {testimonials.map(testi => {
                  const avatarSrc = testi.avatar_url || testi.avatar || `https://i.pravatar.cc/150?u=${testi.id}`;
                  return (
                    <div key={testi.id} className="w-full md:w-1/2 lg:w-1/3 shrink-0 px-3">
                      <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-100 dark:border-slate-700 flex flex-col h-full">
                        <div className="flex mb-5">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={cn('w-4 h-4', i < testi.rating ? 'text-amber-400 fill-current' : 'text-slate-200 dark:text-slate-700')} />
                          ))}
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 italic mb-6 leading-relaxed flex-1">"{testi.content}"</p>
                        <div className="flex items-center gap-3 mt-auto pt-4 border-t border-slate-100 dark:border-slate-700">
                          <Image src={avatarSrc} alt={testi.name} width={40} height={40} className="rounded-full object-cover" />
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">{testi.name}</p>
                            <p className="text-xs text-[#C1272D] font-semibold">{testi.role}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </FadeIn>
          {testimonialsSlider.hasOverflow && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: testimonialsSlider.positionCount }).map((_, i) => (
                <button key={i}
                  onClick={() => testimonialsSlider.setStart(i)}
                  aria-label={`Aller à l'avis ${i + 1}`}
                  className={cn('h-2 rounded-full motion-safe:transition-[width,background-color] duration-200',
                    i === testimonialsSlider.start ? 'w-6 bg-[#C1272D]' : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600')} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ══ 11. CTA FINAL ═══════════════════════════════════════ */}
      <section className="py-14 px-4 bg-slate-50 dark:bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <FadeIn>
            <div className="relative bg-white dark:bg-slate-800 rounded-[2.5rem] overflow-hidden px-10 py-16 text-center border border-slate-200 dark:border-slate-700 shadow-xl">
              {/* Background deco */}
              <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#C1272D]/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl pointer-events-none" />

              <span className="inline-block px-4 py-1.5 bg-[#C1272D]/10 text-[#C1272D] rounded-full text-xs font-black uppercase tracking-widest mb-6 relative">
                {t.home_page.section11_tag}
              </span>
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-5 relative leading-tight">
                {t.home_page.section11_title}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mb-10 relative max-w-lg mx-auto text-lg">
                {t.home_page.section11_text}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center relative">
                <button onClick={openContact}
                  className="flex items-center justify-center gap-2 bg-[#C1272D] text-white px-8 py-4 rounded-2xl font-black text-sm hover:bg-red-600 transition-colors duration-200 shadow-lg shadow-red-500/20">
                  <Phone className="w-4 h-4" /> {t.home_page.section11_cta1}
                </button>
                <button onClick={() => router.push('/services')}
                  className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white border border-slate-200 dark:border-white/20 px-8 py-4 rounded-2xl font-black text-sm hover:bg-slate-200 dark:hover:bg-white/20 transition-colors duration-200">
                  {t.home_page.section11_cta2} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

    </div>
  );
}
