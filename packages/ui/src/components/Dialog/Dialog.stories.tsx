import type { Meta, StoryObj } from '@storybook/react-vite';
import { actionsPresetControl, bodyPresetControl } from '../../utils/docsProps';
import { Button } from '../Button';
import { Input } from '../Input';
import { Dialog, DialogPanel, type DialogProps } from './Dialog';
import { DialogTrigger } from 'react-aria-components';

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg' } as const;

const meta: Meta<DialogProps> = {
  title: 'Components/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  args: {
    size: 'md',
    title: 'Dialog title',
    hideClose: false,
    role: 'dialog',
    children: 'short text' as never,
    actions: 'two buttons' as never,
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    title: { control: 'text' },
    hideClose: {
      control: 'boolean',
      description: 'Figma’s `showClose`, turned round. Keep another way to close the Dialog.',
    },
    role: { control: 'inline-radio', options: ['dialog', 'alertdialog'] },
    actions: actionsPresetControl(),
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
          'Asks for attention or a decision on top of the page. Modal: it sits in a ModalOverlay, which dims the page and blurs it slightly (`Surface/Scrim` with `blur-scrim`) and makes it inert until the Dialog closes.',
          '',
          '**Look.** Width `container-sm` (400px), `container-md` (560px) or `container-lg` (720px). `Surface/Overlay` with a 1px `Border/Neutral/Subtle` line, `radius-lg`, the large shadow, and `space-6` padding and gap. The title is `heading/lg-semibold`; a CloseButton (md) sits top right; the title-to-body gap is `space-2`.',
          '',
          '**Body and actions.** `children` is the body (gap `space-4`): a description in `body/md/md-regular` and `Text/Neutral/Subtle` by default, plus any form, card or list. `actions` holds up to three Buttons, right-aligned with a `space-3` gap: tertiary, secondary, then the main action. For a destructive action, make the main Button `danger` and use `role="alertdialog"`.',
          '',
          '**Phones.** Below md (768px) the same content opens as a BottomSheet (dialog variant).',
          '',
          '**Scrim.** The ModalOverlay is `Surface/Scrim` with the scrim blur (`blur-scrim`, a 2px backdrop blur: Figma’s `blur/light/scrim` at half its radius, the same in both themes), so the page dims and softens slightly. Only the opacity fades: the blur radius is never animated. Under `prefers-reduced-transparency: reduce` the blur turns off and the dim stays.',
          '',
          '**Code.** `<DialogTrigger><Button … /><Dialog title actions={…}>{children}</Dialog></DialogTrigger>`, built on React Aria’s `ModalOverlay`, `Modal` and `Dialog`. `role="dialog"` (or `alertdialog`) with `aria-modal`, labelled by the title and described by the body. Focus moves in and is trapped; Esc and the CloseButton close it; focus returns to the trigger. Tapping the scrim closes it too, except for an alertdialog.',
          '',
          '**Not done yet.** The Dialog fades in and out; it has no scale or slide.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<DialogProps>;

const sample = (
  <p>Explain what happens next in one or two short sentences, so nobody has to guess.</p>
);
const buttons = (
  <>
    <Button label="Cancel" variant="secondary" />
    <Button label="Save" />
  </>
);

// The `children` and `actions` controls hold the name of a preset; these turn it into content.
const bodyFor = (name: unknown) =>
  name === 'long text (scrolls)' ? (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <p key={i}>
          Explain what happens next in one or two short sentences, so nobody has to guess. Say what
          changes, who sees it and how to undo it.
        </p>
      ))}
    </>
  ) : name === 'form' ? (
    <>
      <Input label="Name" autoComplete="name" />
      <Input label="Email" type="email" autoComplete="email" />
    </>
  ) : (
    sample
  );
const actionsFor = (name: unknown) =>
  name === 'none' ? undefined : name === 'one button' ? (
    <Button label="Got it" />
  ) : name === 'destructive' ? (
    <>
      <Button label="Cancel" variant="tertiary" />
      <Button label="Delete project" variant="danger" />
    </>
  ) : (
    buttons
  );

// The Dialog drawn on the page, so the controls show. Real dialogs open from a trigger.
export const Playground: Story = {
  render: ({ size = 'md', title, hideClose, role, children, actions }) => (
    <div className={`w-full ${widths[size]}`}>
      <DialogPanel title={title} hideClose={hideClose} role={role} actions={actionsFor(actions)}>
        {bodyFor(children)}
      </DialogPanel>
    </div>
  ),
};

export const FromAButton: Story = {
  name: 'From a button',
  render: ({ size, title, hideClose, children, actions }) => (
    <DialogTrigger>
      <Button label="Open dialog" variant="secondary" />
      <Dialog size={size} title={title} hideClose={hideClose} actions={actionsFor(actions)}>
        {bodyFor(children)}
      </Dialog>
    </DialogTrigger>
  ),
};

export const Destructive: Story = {
  tags: ['!autodocs'],
  render: () => (
    <DialogTrigger>
      <Button label="Delete project" variant="danger" />
      <Dialog
        size="sm"
        title="Delete this project?"
        role="alertdialog"
        actions={
          <>
            <Button label="Cancel" variant="tertiary" />
            <Button label="Delete project" variant="danger" />
          </>
        }
      >
        <p>This removes the project and everything in it. You cannot undo it.</p>
      </Dialog>
    </DialogTrigger>
  ),
};

export const Sizes: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-col gap-6">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} className={`w-full ${widths[size]}`}>
          <DialogPanel title={`Size ${size}`} actions={buttons}>
            {sample}
          </DialogPanel>
        </div>
      ))}
    </div>
  ),
};
