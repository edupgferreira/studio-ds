import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  // The font files, for Storybook's own interface (see manager-head.html).
  staticDirs: [
    { from: '../src/fonts', to: '/fonts' },
    // The favicon and icons, at the root of the build (pnpm icons).
    { from: '../src/brand', to: '/' },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes'],
  viteFinal: (viteConfig) =>
    mergeConfig(viteConfig, {
      plugins: [tailwindcss()],
      // Relative asset paths, so the build works at /design-system/ on
      // edupgferreira.github.io/studio-ds and on the custom domain.
      base: './',
    }),
};

export default config;
