'use client';

import React from 'react';
import ContactCTA from '@/shared/components/ui/ContactCTA';
import { useLang } from '@/shared/context/LanguageContext';

export default function TrainingQuoteCTA({ className }: { className?: string }) {
  const { t } = useLang();
  const { cta_title, cta_text, cta_btn } = t.formation_page;

  return <ContactCTA className={className} title={cta_title} description={cta_text} label={cta_btn} />;
}
