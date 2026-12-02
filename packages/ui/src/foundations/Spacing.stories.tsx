import type { Meta, StoryObj } from '@storybook/react-vite';
import { SpacingPage } from './SpacingPage';

const meta: Meta = { title: 'Foundations/Spacing', parameters: { layout: 'fullscreen' } };
export default meta;

export const Overview: StoryObj = { render: () => <SpacingPage /> };
