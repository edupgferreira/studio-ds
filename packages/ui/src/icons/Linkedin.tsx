import type { SVGProps } from 'react';

// The LinkedIn mark (Custom / Brands in the Figma Icons & Media library, not in Lucide): a filled
// rounded square with the "in" cut out, on the same 24px grid as a lucide-react icon. It takes
// `size` and `color` like one, and is decorative unless it is labelled.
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
        transform="translate(2 2)"
        fillRule="nonzero"
        d="M 0 1.4325 C 0 0.64125 0.6575 0 1.46875 0 L 18.53125 0 C 19.3425 0 20 0.64125 20 1.4325 L 20 18.5675 C 20 19.35875 19.3425 20 18.53125 20 L 1.46875 20 C 0.6575 20 0 19.35875 0 18.5675 L 0 1.4325 Z M 6.17875 16.7425 L 6.17875 7.71125 L 3.1775 7.71125 L 3.1775 16.7425 L 6.17875 16.7425 Z M 4.67875 6.4775 C 5.725 6.4775 6.37625 5.785 6.37625 4.9175 C 6.3575 4.03125 5.72625 3.3575 4.69875 3.3575 C 3.67125 3.3575 3 4.0325 3 4.9175 C 3 5.785 3.65125 6.4775 4.65875 6.4775 L 4.67875 6.4775 Z M 10.81375 16.7425 L 10.81375 11.69875 C 10.81375 11.42875 10.83375 11.15875 10.91375 10.96625 C 11.13 10.4275 11.62375 9.86875 12.45375 9.86875 C 13.54 9.86875 13.97375 10.69625 13.97375 11.91125 L 13.97375 16.7425 L 16.975 16.7425 L 16.975 11.5625 C 16.975 8.7875 15.495 7.4975 13.52 7.4975 C 11.9275 7.4975 11.21375 8.3725 10.81375 8.98875 L 10.81375 9.02 L 10.79375 9.02 L 10.81375 8.98875 L 10.81375 7.71125 L 7.81375 7.71125 C 7.85125 8.55875 7.81375 16.7425 7.81375 16.7425 L 10.81375 16.7425 Z"
        fill={color}
      />
    </svg>
  );
}
