import { useEffect, type ComponentProps } from 'react';
import { DocsContainer } from '@storybook/addon-docs/blocks';

type Props = ComponentProps<typeof DocsContainer>;
type Globals = { globals?: { theme?: string } };

const apply = (theme?: string) =>
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');

// The theme switcher (addon-themes) sets [data-theme] from a decorator, and a decorator only runs
// when a story is on the page. A docs page without a story (the Introduction) never gets it, so it
// stayed Light. This container follows the same global on every docs page.
export function ThemedDocsContainer(props: Props) {
  const { channel } = props.context;
  useEffect(() => {
    // The theme in the URL (`globals=theme:dark`) is there on first load, before any event.
    const fromUrl = /(?:^|;)theme:(\w+)/.exec(
      new URLSearchParams(location.search).get('globals') ?? '',
    );
    apply(fromUrl?.[1]);
    const onGlobals = (e: Globals) => apply(e.globals?.theme);
    channel.on('setGlobals', onGlobals);
    channel.on('globalsUpdated', onGlobals);
    return () => {
      channel.off('setGlobals', onGlobals);
      channel.off('globalsUpdated', onGlobals);
    };
  }, [channel]);
  return <DocsContainer {...props} />;
}
