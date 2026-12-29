import type { SVGProps } from 'react';

// The Instagram mark (Custom / Brands in the Figma Icons & Media library, not in Lucide),
// outlined like every social icon (decision 096). It takes `size` and `color` like a lucide-react
// icon, and is decorative unless it is labelled. The paths are the SVG exported from Figma
// (docs/handoff/icons/instagram.svg); a test keeps them equal.
export interface InstagramProps extends Omit<
  SVGProps<SVGSVGElement>,
  'color' | 'width' | 'height'
> {
  size?: number | string;
  color?: string;
}

export function Instagram({ size = 24, color = 'currentColor', ...props }: InstagramProps) {
  const labelled = props['aria-label'] || props['aria-labelledby'];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={labelled ? undefined : true}
      {...props}
    >
      <path
        d="M12 7C14.7614 7 17 9.23858 17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7ZM12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
      />
      <path
        d="M17.0098 6C17.5621 6 18.0098 6.44772 18.0098 7C18.0098 7.55228 17.5621 8 17.0098 8H17C16.4477 8 16 7.55228 16 7C16 6.44772 16.4477 6 17 6H17.0098Z"
        fill={color}
      />
      <path
        d="M16 2C19.3137 2 22 4.68629 22 8V16C22 19.3137 19.3137 22 16 22H8C4.68629 22 2 19.3137 2 16V8C2 4.68629 4.68629 2 8 2H16ZM8 4C5.79086 4 4 5.79086 4 8V16C4 18.2091 5.79086 20 8 20H16C18.2091 20 20 18.2091 20 16V8C20 5.79086 18.2091 4 16 4H8Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
      />
    </svg>
  );
}
