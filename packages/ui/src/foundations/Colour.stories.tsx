import type { Meta, StoryObj } from '@storybook/react-vite';
import { PrimitiveColourPage, SemanticColourPage } from './ColourPage';

const meta: Meta = { title: 'Foundations/Colour', parameters: { layout: 'fullscreen' } };
export default meta;

export const Primitives: StoryObj = { render: () => <PrimitiveColourPage /> };
export const Semantic: StoryObj = { render: () => <SemanticColourPage /> };
