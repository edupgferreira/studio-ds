import type { Meta, StoryObj } from '@storybook/react-vite';
import { IconsPage } from './IconsPage';

const meta: Meta = { title: 'Foundations/Icons', parameters: { layout: 'fullscreen' } };
export default meta;

export const Library: StoryObj = { render: () => <IconsPage /> };
