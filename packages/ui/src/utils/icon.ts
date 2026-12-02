import type { ComponentType } from 'react';

// An icon passed as a component (a lucide-react icon, or Pix), so the component can size and
// colour it with token classes. Lucide's `LucideIcon` and `Pix` both fit.
export type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
