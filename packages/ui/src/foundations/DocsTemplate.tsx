import {
  Controls,
  Description,
  Primary,
  Stories,
  Subtitle,
  Title,
  useOf,
} from '@storybook/addon-docs/blocks';
import { Logo } from '../components/Logo';
import './docs.css';

// The layout of every component docs page: the same first line as the Foundations pages (the
// small Logo and “Studio Components”), then Storybook's own blocks in their usual order.
export function DocsTemplate() {
  const { preparedMeta } = useOf('meta', ['meta']);
  const group = preparedMeta.title.split('/')[0];
  return (
    <>
      <div className="sb-unstyled flex items-center gap-2 pb-4 body-sm-regular text-neutral-subtle">
        <Logo size="md" />
        Studio {group}
      </div>
      <Title />
      <Subtitle />
      <Description />
      <Primary />
      <Controls />
      <Stories />
    </>
  );
}
