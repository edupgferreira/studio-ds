import type { IconComponent } from '@studio/ui';
import { Bookmark, CpuAi, CreditCard, MessageCircle, Smartphone } from 'lucide-react';

// The texts under About, from Figma's Home frame (node 9:186). The introduction is still a
// placeholder: replace it before the site goes public.
export const INTRO =
  'Brief description of myself to colleagues and potential workers. Product Designer with 7 years’ experience across SaaS platforms and startups, in sectors such as Conversational AI, Fintech and CRM.';

export const CHAPTERS: { icon: IconComponent; label: string; description: string }[] = [
  {
    icon: Bookmark,
    label: 'Education',
    description:
      'Two years of Film at the Federal University of Ceará, UX Design at EBAC, and English in Bristol, UK.',
  },
  {
    icon: Smartphone,
    label: 'First products',
    description:
      'A mobile app for engineers on construction sites at Konstroi, then the web platform HR teams use to run payroll at Somapay.',
  },
  {
    icon: CreditCard,
    label: 'Fintech',
    description:
      'FortBrasil’s Design System and an app redesign, rated 4.2 on Google Play and 4.9 on the App Store one year after launch.',
  },
  {
    icon: MessageCircle,
    label: 'Conversational AI',
    description:
      'Data and integrations for RD Station Conversas at RD Station · TOTVS, and regular contributions to the company’s Design System.',
  },
  {
    icon: CpuAi,
    label: 'Now',
    description:
      'Building Studio DS, a Design System in Figma and React, and prototyping in code with Claude Code.',
  },
];
