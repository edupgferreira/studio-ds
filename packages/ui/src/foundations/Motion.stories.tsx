import type { Meta, StoryObj } from '@storybook/react-vite';
import { MotionPage } from './MotionPage';

const meta: Meta = { title: 'Foundations/Motion', parameters: { layout: 'fullscreen' } };
export default meta;

export const Overview: StoryObj = { render: () => <MotionPage /> };
