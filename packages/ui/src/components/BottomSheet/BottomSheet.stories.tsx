import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, Pencil, Trash } from 'lucide-react';
import { DialogTrigger } from 'react-aria-components';
import { actionsPresetControl, bodyPresetControl } from '../../utils/docsProps';
import { Button } from '../Button';
import { Input } from '../Input';
import { MenuItem } from '../MenuItem';
import { BottomSheet, BottomSheetPanel, type BottomSheetProps } from './BottomSheet';

const meta: Meta<BottomSheetProps> = {
  title: 'Components/BottomSheet',
  component: BottomSheet,
  tags: ['autodocs'],
  args: {
    variant: 'dialog',
    title: 'Sheet title',
    showHandle: true,
    showHeader: true,
    hideClose: false,
    role: 'dialog',
    children: 'short text' as never,
    actions: 'two buttons' as never,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['menu', 'dialog'] },
    title: { control: 'text' },
    showHandle: { control: 'boolean' },
    showHeader: { control: 'boolean' },
    hideClose: {
      control: 'boolean',
      description: 'Figma’s `showClose`, turned round. Keep the CloseButton or a Cancel button.',
    },
    role: { control: 'inline-radio', options: ['dialog', 'alertdialog'] },
    onAction: { action: 'action' },
    actions: {
      ...actionsPresetControl(),
      if: { arg: 'variant', eq: 'dialog' },
    },
    children: bodyPresetControl,
    isOpen: { table: { disable: true } },
    defaultOpen: { table: { disable: true } },
    onOpenChange: { table: { disable: true } },
    isDismissable: { table: { disable: true } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Slides up from the bottom of the screen for a menu of actions, or as the phone version of a Dialog. Modal: it sits in a ModalOverlay, which dims the page and blurs it slightly (`Surface/Scrim` with `blur-scrim`) and makes it inert.',
          '',
          '**Motion.** The sheet slides up from below the screen over a fading scrim: in at `duration-moderate` with `ease-enter`, out at `duration-fast` with `ease-exit`. With reduced motion only the fade stays (the movement is behind `motion-safe:`).',
          '',
          '**Look.** Full width, `Surface/Overlay`, `radius-xl` on the top corners only, the large shadow. Padding `space-4` on the sides and `space-8` at the bottom, `space-3` gap. The handle area is 16px tall and always there, so the space above the header stays the same when `showHandle` is off. The handle is 40 by 4, fully round, `Border/Neutral/Default`. The header has a `heading/lg-semibold` title and a CloseButton (md).',
          '',
          '**Variants.** `menu` holds MenuItem rows (lg, 48px), any number, destructive ones in the danger variant; choosing one runs `onAction` and closes the sheet. `dialog` holds a description (`body/md/md-regular`, gap `space-4`) plus any form, card or list, and `actions`: full-width lg Buttons, stacked, the main action first (list them in the Dialog’s order; the sheet reverses them).',
          '',
          '**Scrim.** The ModalOverlay is `Surface/Scrim` with the scrim blur (`blur-scrim`, a 2px backdrop blur: Figma’s `blur/light/scrim` at half its radius, the same in both themes), so the page dims and softens slightly. Only the opacity fades: the blur radius is never animated. Under `prefers-reduced-transparency: reduce` the blur turns off and the dim stays.',
          '',
          '**Code.** `<DialogTrigger><Button … /><BottomSheet title actions={…}>{children}</BottomSheet></DialogTrigger>`, built on React Aria’s `ModalOverlay`, `Modal` and `Dialog` pinned to the bottom. `role="dialog"` (or `alertdialog`) with `aria-modal`, labelled by the title (an `aria-label` when `showHeader` is off). The handle is decorative: swiping down is only a shortcut, so keep the CloseButton or a Cancel button, plus Esc and tapping the scrim. Focus is trapped and returns to the trigger.',
          '',
          '**Not done yet.** The device safe area is not added to the bottom padding, and there is no token for the 90%-of-the-screen maximum height, so the sheet only stops at the screen’s edge and then scrolls.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<BottomSheetProps>;

const items = (
  <>
    <MenuItem id="edit" label="Edit" iconBefore={Pencil} />
    <MenuItem id="copy" label="Duplicate" iconBefore={Copy} />
    <MenuItem id="delete" label="Delete project" iconBefore={Trash} variant="danger" />
  </>
);
const body = <p>Explain what happens next in one or two short sentences.</p>;
const bodyFor = (name: unknown) =>
  name === 'long text (scrolls)' ? (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <p key={i}>
          Explain what happens next in one or two short sentences. Say what changes and how to undo
          it.
        </p>
      ))}
    </>
  ) : name === 'form' ? (
    <>
      <Input label="Name" autoComplete="name" />
      <Input label="Email" type="email" autoComplete="email" />
    </>
  ) : (
    body
  );
const actionsFor = (name: unknown) =>
  name === 'none' ? undefined : name === 'one button' ? (
    <Button label="Got it" size="lg" />
  ) : name === 'destructive' ? (
    <>
      <Button label="Delete project" variant="danger" size="lg" />
      <Button label="Cancel" variant="tertiary" size="lg" />
    </>
  ) : (
    buttons
  );
const buttons = (
  <>
    <Button label="Cancel" variant="tertiary" size="lg" />
    <Button label="Save" size="lg" />
  </>
);

// The sheet drawn on the page at phone width, so the controls show. Real sheets open from a trigger.
export const Playground: Story = {
  render: ({
    variant,
    title,
    showHandle,
    showHeader,
    hideClose,
    role,
    onAction,
    children,
    actions,
  }) => (
    <div className="w-full max-w-sm">
      <BottomSheetPanel
        variant={variant}
        title={title}
        showHandle={showHandle}
        showHeader={showHeader}
        hideClose={hideClose}
        role={role}
        onAction={onAction}
        actions={variant === 'dialog' ? actionsFor(actions) : undefined}
      >
        {variant === 'menu' ? items : bodyFor(children)}
      </BottomSheetPanel>
    </div>
  ),
};

export const FromAButton: Story = {
  name: 'From a button',
  render: ({ variant, title, showHandle, showHeader, hideClose, children, actions }) => (
    <DialogTrigger>
      <Button label="Open sheet" variant="secondary" />
      <BottomSheet
        variant={variant}
        title={title}
        showHandle={showHandle}
        showHeader={showHeader}
        hideClose={hideClose}
        actions={variant === 'dialog' ? actionsFor(actions) : undefined}
      >
        {variant === 'menu' ? items : bodyFor(children)}
      </BottomSheet>
    </DialogTrigger>
  ),
};

export const Variants: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      <div className="w-full max-w-sm">
        <BottomSheetPanel variant="menu" title="Project">
          {items}
        </BottomSheetPanel>
      </div>
      <div className="w-full max-w-sm">
        <BottomSheetPanel variant="dialog" title="Delete this project?" actions={buttons}>
          {body}
        </BottomSheetPanel>
      </div>
    </div>
  ),
};
