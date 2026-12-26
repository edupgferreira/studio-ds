import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './Avatar';
import photo from './eduardo-ferreira.jpg';

const sizes = ['sm', 'md', 'lg', 'xl'] as const;
const NAME = 'Eduardo Ferreira';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  args: { size: 'md', name: NAME, src: 'photo', decorative: false },
  argTypes: {
    size: { control: 'select', options: sizes },
    name: { control: 'text' },
    // A choice, not a text box: typing a URL would load a broken photo at every keystroke.
    src: {
      control: 'select',
      options: ['photo', 'none'],
      mapping: { photo, none: undefined },
    },
    decorative: { control: 'boolean' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Shows who a person is: their photo, their initials or an icon.',
          '',
          '**Shape.** Always a circle (`radius-full`), and only for people. Brands, clients and products keep a rounded square, like the Logo, so the shape alone tells them apart.',
          '',
          '**Sizes.** `sm` 32px for bylines and dense lists, `md` 40px next to a name and a role, `lg` 48px and `xl` 64px for a profile or an “about me” block.',
          '',
          '**What it shows.** Figma’s `content` is design only: in code it follows the data. The photo if `src` loads; the initials if there is no photo or it fails, from the first letters of the first and last names; the `user` icon if there is no `name`. The fill is `Background/Neutral/Default`, which also shows while the photo loads. The initials are `Text/Neutral/Default` and the icon `Icon/Neutral/Subtle`.',
          '',
          '**Photos.** Square and at least 192px, so they stay sharp at 64px on 3× screens. Crop close: the head fills about 70% of the height, so the face still reads at 32px. Use one crop for every size. The photo is cropped to fill the circle, never stretched.',
          '',
          '**Accessibility.** The avatar is an image named by `name`, so screen readers hear the person and never the letters. When the name is written next to it, set `decorative` so it isn’t read twice. Without a name it is always hidden. It isn’t interactive: put it inside a link or a button, which carries the focus ring and the touch target.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Photo: Story = {
  render: (args) => (
    <div className="flex items-center gap-6">
      {sizes.map((size) => (
        <Avatar key={size} {...args} size={size} name={`Photo ${size}`} />
      ))}
    </div>
  ),
};

export const Initials: Story = {
  args: { src: undefined },
  render: (args) => (
    <div className="flex items-center gap-6">
      {sizes.map((size) => (
        <Avatar key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

export const Icon: Story = {
  args: { src: undefined, name: undefined },
  render: (args) => (
    <div className="flex items-center gap-6">
      {sizes.map((size) => (
        <Avatar key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

/** The name is written next to it, so the avatar is `decorative`. */
export const Byline: Story = {
  args: { decorative: true },
  render: (args) => (
    <div className="flex items-center gap-3">
      <Avatar {...args} />
      <div className="flex flex-col">
        <span className="body-sm-semibold text-neutral-default">{NAME}</span>
        <span className="body-sm-regular text-neutral-subtle">Product Designer</span>
      </div>
    </div>
  ),
};

/** The link takes its name from the avatar and carries the focus ring. */
export const InALink: Story = {
  render: (args) => (
    <a
      href="#about"
      className="inline-flex rounded-full outline-none focus-visible:focus-ring-outside"
    >
      <Avatar {...args} />
    </a>
  ),
};

// A photo that can't load, so the browser check can prove the initials take its place.
export const BrokenPhoto: Story = {
  tags: ['!autodocs'],
  args: { src: 'data:image/png;base64,broken' },
};
