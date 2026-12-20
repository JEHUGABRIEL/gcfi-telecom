'use client';

import React from 'react';
import { ArrowUp, Mail, Phone, MapPin } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import LanguageSwitcher from './LanguageSwitcher';
import { useLang } from '@/shared/context/LanguageContext';
import { useContact } from '@/shared/context/ContactContext';
import { trackPhoneClick, trackSocialClick } from '@/shared/lib/ga-events';

/* ── Icônes SVG officielles des réseaux sociaux ──────────────── */
const FacebookIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.791-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.883v2.255h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
  </svg>
);

const XIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const LinkedinIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);

const TikTokIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.75a4.85 4.85 0 01-1.01-.06z"/>
  </svg>
);

const SOCIAL_LINKS = [
  { Icon: FacebookIcon, href: 'https://www.facebook.com/share/1EUN5LxJmK/?mibextid=wwXIfr', label: 'Facebook' },
  { Icon: XIcon,        href: 'https://twitter.com',                                          label: 'X' },
  { Icon: LinkedinIcon, href: 'https://linkedin.com',                                         label: 'LinkedIn' },
  { Icon: TikTokIcon,   href: 'https://www.tiktok.com/@gcfi_telecom',                         label: 'TikTok' },
];

const linkClass = 'rounded-sm text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400';

export default function Footer() {
  const { t } = useLang();
  const { openContact } = useContact();

  return (
    <footer className="border-t-4 border-[#C1272D] bg-[#16171b] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 py-12 sm:gap-x-10 lg:grid-cols-[1.15fr_0.8fr_0.9fr_1.2fr] lg:py-16">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400">
              <Image src="/favicon.svg" alt="" width={44} height={44} unoptimized />
              <span className="text-xl font-bold tracking-tight">GCFI Telecom</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-300">{t.footer.tagline}</p>
          </div>

          <nav aria-label={t.footer.services_title}>
            <h2 className="mb-4 text-sm font-bold">{t.footer.services_title}</h2>
            <ul className="space-y-3 text-sm">
              <li><Link href="/formation" className={linkClass}>{t.footer.service_formation}</Link></li>
              <li><Link href="/boutique" className={linkClass}>{t.footer.service_boutique}</Link></li>
              <li><Link href="/services" className={linkClass}>{t.footer.service_reseau}</Link></li>
              <li><button type="button" onClick={openContact} className={`${linkClass} text-left`}>{t.footer.service_devis}</button></li>
            </ul>
          </nav>

          <nav aria-label={t.footer.links_title}>
            <h2 className="mb-4 text-sm font-bold">{t.footer.links_title}</h2>
            <ul className="space-y-3 text-sm">
              <li><Link href="/blog" className={linkClass}>{t.footer.link_blog}</Link></li>
              <li><Link href="/#realisations" className={linkClass}>{t.home_page.section6_title}</Link></li>
              <li><button type="button" onClick={openContact} className={`${linkClass} text-left`}>{t.footer.link_contact}</button></li>
            </ul>
          </nav>

          <div className="col-span-2 lg:col-span-1">
            <h2 className="mb-4 text-sm font-bold">{t.footer.contact_title}</h2>
            <address className="space-y-3 text-sm not-italic leading-relaxed text-slate-300">
              <p className="flex items-start gap-2.5">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-400" />
                <span>{t.footer.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone aria-hidden="true" className="size-4 shrink-0 text-red-400" />
                <a href="tel:+23672727208" onClick={() => trackPhoneClick('footer')} className={linkClass}>+236 72 72 72 08</a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail aria-hidden="true" className="size-4 shrink-0 text-red-400" />
                <a href="mailto:gcfitelecom@gmail.com" className={`${linkClass} wrap-anywhere`}>gcfitelecom@gmail.com</a>
              </p>
            </address>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-5 border-t border-white/15 py-6">
          <p className="max-w-xl text-sm leading-relaxed text-slate-300">{t.footer.description}</p>
          <div className="flex flex-wrap gap-2.5">
            {SOCIAL_LINKS.map(({ Icon, href, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                onClick={() => trackSocialClick(label)}
                className="grid size-10 place-items-center rounded-full border border-white/20 text-slate-200 transition-colors hover:border-[#C1272D] hover:bg-[#C1272D] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400">
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-white/15 py-5 pb-24 text-sm md:pb-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs">
            <Link href="/confidentialite" className={linkClass}>{t.footer.privacy}</Link>
            <Link href="/confidentialite#5-cookies-et-technologies-similaires" className={linkClass}>{t.footer.cookies}</Link>
            <Link href="/conditions" className={linkClass}>{t.footer.terms}</Link>
            <a href="#top" className={`${linkClass} inline-flex items-center gap-1.5`}>
              {t.footer.back_to_top} <ArrowUp aria-hidden="true" className="size-3.5" />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher variant="footer" />
            <p className="text-xs text-slate-400">© {new Date().getFullYear()} {t.footer.copyright} {t.footer.rights}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
