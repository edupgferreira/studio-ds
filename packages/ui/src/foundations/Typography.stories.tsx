import type { Meta, StoryObj } from '@storybook/react-vite';
import { TypographyOverviewPage, TypographySpecsPage } from './TypographyPage';

const meta: Meta = { title: 'Foundations/Typography', parameters: { layout: 'fullscreen' } };
export default meta;

export const Overview: StoryObj = { render: () => <TypographyOverviewPage /> };
export const Specs: StoryObj = { render: () => <TypographySpecsPage /> };
