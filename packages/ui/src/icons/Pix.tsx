import type { SVGProps } from 'react';

// The custom Pix icon (not in Lucide). Same props as a lucide-react icon: `size` and `color`.
// The paths are the SVG exported from Figma (docs/handoff/icons/pix.svg); a test keeps them equal.
export interface PixProps extends Omit<SVGProps<SVGSVGElement>, 'color' | 'width' | 'height'> {
  size?: number | string;
  color?: string;
}

export function Pix({ size = 24, color = 'currentColor', ...props }: PixProps) {
  // Decorative unless it is labelled.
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
        d="M17.5973 17.2999C16.8126 17.2999 16.0746 16.9943 15.5197 16.4397L12.52 13.4399C12.3093 13.2287 11.9423 13.2293 11.7317 13.4399L8.721 16.4507C8.16612 17.0053 7.4281 17.3108 6.64345 17.3108H6.05228L9.85161 21.1101C11.0381 22.2966 12.9619 22.2966 14.1485 21.1101L17.9586 17.2999H17.5973Z"
        fill={color}
      />
      <path
        d="M6.64342 6.68908C7.42807 6.68908 8.16609 6.9946 8.72097 7.54921L11.7317 10.5605C11.9485 10.7774 12.3026 10.7782 12.5199 10.5602L15.5197 7.56019C16.0746 7.00557 16.8126 6.70006 17.5972 6.70006H17.9586L14.1485 2.88994C12.9619 1.70335 11.0381 1.70335 9.85157 2.88994L6.05242 6.68909L6.64342 6.68908Z"
        fill={color}
      />
      <path
        d="M21.1101 9.85154L18.8077 7.54908C18.757 7.56939 18.7021 7.58206 18.6441 7.58206H17.5973C17.056 7.58206 16.5262 7.80159 16.1438 8.1843L13.1441 11.1841C12.8634 11.4648 12.4945 11.6052 12.126 11.6052C11.7571 11.6052 11.3885 11.4648 11.1079 11.1843L8.0969 8.17333C7.71446 7.79053 7.18466 7.5711 6.64343 7.5711H5.35621C5.3013 7.5711 5.25 7.55816 5.20156 7.53992L2.88994 9.85154C1.70335 11.0381 1.70335 12.9618 2.88994 14.1484L5.20147 16.46C5.24999 16.4417 5.3013 16.4288 5.35621 16.4288H6.64343C7.18466 16.4288 7.71446 16.2093 8.0969 15.8266L11.1076 12.8159C11.6518 12.2722 12.6005 12.272 13.1441 12.8162L16.1438 15.8157C16.5262 16.1984 17.056 16.4179 17.5973 16.4179H18.6441C18.7021 16.4179 18.757 16.4305 18.8077 16.4509L21.1101 14.1484C22.2966 12.9618 22.2966 11.0381 21.1101 9.85154Z"
        fill={color}
      />
    </svg>
  );
}
