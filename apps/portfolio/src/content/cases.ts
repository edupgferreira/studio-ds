import type { CaseItemProps } from '../components/CaseItem';

// The projects under Work, with the texts from Figma's Home frame (node 9:186). They're
// placeholders: replace them, and add the covers, before the site goes public.
export type Case = Pick<
  CaseItemProps,
  | 'coverSide'
  | 'coverTone'
  | 'caption'
  | 'headline'
  | 'subtitle'
  | 'facts'
  | 'points'
  | 'tags'
  | 'cover'
>;

const subtitle =
  'Product Designer with 7 years’ experience across SaaS platforms and startups, in sectors such as Conversational AI, Fintech and CRM.';
const points = [
  'Role: what you owned',
  'Decision: the one that mattered most',
  'Result: what changed, with a number if you have one',
];
const tags: Case['tags'] = [
  { label: 'Label', variant: 'highlight-subtle' },
  { label: 'Label', variant: 'neutral' },
];

export const CASES: Case[] = [
  {
    caption: 'RD Station Conversas',
    headline: 'Case 01:',
    subtitle,
    facts: [
      { label: 'My role', value: 'Product Designer' },
      { label: 'Built for', value: 'Sales teams' },
      { label: 'Delivery', value: 'Two releases' },
    ],
    points,
    tags,
  },
  {
    coverTone: 'accent',
    caption: 'RD Station · TOTVS',
    headline: 'Case 02:',
    subtitle,
    points,
    tags,
  },
  { coverTone: 'info', caption: 'FortBrasil', headline: 'Case 03:', subtitle, points, tags },
];
