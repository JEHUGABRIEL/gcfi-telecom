'use client';

import React from 'react';
import Link from 'next/link';
import BrushedTitle from './BrushedTitle';
import { useContact } from '@/shared/context/ContactContext';

type ContactCTAProps = {
  title: string;
  description: string;
  label: string;
  className?: string;
  secondaryLink?: { href: string; label: string };
};

export default function ContactCTA({ title, description, label, className, secondaryLink }: ContactCTAProps) {
  const { openContact } = useContact();

  return (
    <section className={className}>
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#C1272D] p-6 text-white shadow-xl shadow-blue-500/20 sm:p-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="title-brush-on-black mb-4 text-3xl font-bold"><BrushedTitle title={title} /></h2>
            <p>{description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={openContact}
              className="rounded-full bg-white px-6 py-4 font-bold text-[#C1272D] hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-8">
              {label}
            </button>
            {secondaryLink && (
              <Link href={secondaryLink.href} className="rounded-full border border-white/60 px-6 py-4 font-bold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                {secondaryLink.label}
              </Link>
            )}
          </div>
        </div>
        <div aria-hidden="true" className="absolute -right-20 -top-20 -z-10 size-64 rounded-full bg-white/5" />
        <div aria-hidden="true" className="absolute -bottom-20 -left-20 -z-10 size-64 rounded-full bg-white/5" />
      </div>
    </section>
  );
}
