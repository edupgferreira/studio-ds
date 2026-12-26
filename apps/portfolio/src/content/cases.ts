import type { CaseItemProps } from '../components/CaseItem';

// The projects under Work, with the texts from Figma's Home frame (node 9:186). They're
// placeholders: replace them, and add the covers, before the site goes public.
export type Case = Pick<
  CaseItemProps,
  'coverSide' | 'caption' | 'headline' | 'subtitle' | 'points' | 'tags' | 'cover'
>;

const subtitle =
  'Product Designer with 7 years’ experience across SaaS platforms and startups, in sectors such as Conversational AI, Fintech and CRM.';
const points = [
  'Role: what you owned',
  'Decision: the one that mattered most',
  'Result: what changed, with a number if you have one',
];
const tags = ['Label one', 'Label two'];

export const CASES: Case[] = [
  { caption: 'RD Station Conversas', headline: 'Case 01:', subtitle, points, tags },
  {
    coverSide: 'right',
    caption: 'RD Station · TOTVS',
    headline: 'Case 02:',
    subtitle,
    points,
    tags,
  },
  { caption: 'FortBrasil', headline: 'Case 03:', subtitle, points, tags },
];
