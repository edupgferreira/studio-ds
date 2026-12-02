import type { Meta, StoryObj } from '@storybook/react-vite';
import { EffectsPage } from './EffectsPage';

const meta: Meta = { title: 'Foundations/Effects', parameters: { layout: 'fullscreen' } };
export default meta;

export const Overview: StoryObj = { render: () => <EffectsPage /> };
