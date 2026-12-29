import type { SVGProps } from 'react';

// The LinkedIn mark (Custom / Brands in the Figma Icons & Media library, not in Lucide): an
// outlined rounded square around "in", in the 20px frame with the 2px stroke that every social
// icon shares (decision 096). The letters come from Tabler Icons (MIT). It takes `size` and
// `color` like a lucide-react icon, and is decorative unless it is labelled. The paths are the
// SVG exported from Figma (docs/handoff/icons/linkedin.svg); a test keeps them equal.
export interface LinkedinProps extends Omit<SVGProps<SVGSVGElement>, 'color' | 'width' | 'height'> {
  size?: number | string;
  color?: string;
}

export function Linkedin({ size = 24, color = 'currentColor', ...props }: LinkedinProps) {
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
        d="M8 10C8.55228 10 9 10.4477 9 11V16C9 16.5523 8.55228 17 8 17C7.44772 17 7 16.5523 7 16V11C7 10.4477 7.44772 10 8 10Z"
        fill={color}
      />
      <path
        d="M14 10C14.7957 10 15.5585 10.3163 16.1211 10.8789C16.6837 11.4415 17 12.2043 17 13V16C17 16.5523 16.5523 17 16 17C15.4477 17 15 16.5523 15 16V13C15 12.7348 14.8946 12.4805 14.707 12.293C14.5195 12.1054 14.2652 12 14 12C13.7348 12 13.4805 12.1054 13.293 12.293C13.1054 12.4805 13 12.7348 13 13V16C13 16.5523 12.5523 17 12 17C11.4477 17 11 16.5523 11 16V11C11 10.4477 11.4477 10 12 10C12.2774 10 12.5278 10.1135 12.709 10.2959C13.1088 10.1049 13.5484 10 14 10Z"
        fill={color}
      />
      <path
        d="M8 7C8.55228 7 9 7.44772 9 8V8.00977C9 8.56205 8.55228 9.00977 8 9.00977C7.44772 9.00977 7 8.56205 7 8.00977V8C7 7.44772 7.44772 7 8 7Z"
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
