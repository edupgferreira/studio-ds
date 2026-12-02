import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShapePage } from './ShapePage';

const meta: Meta = { title: 'Foundations/Radius and border', parameters: { layout: 'fullscreen' } };
export default meta;

export const Overview: StoryObj = { render: () => <ShapePage /> };
