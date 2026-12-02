// Viewports at the Layout breakpoints.
// md (768) and lg (1024) are the Breakpoint tokens (decisions 007 and 020).
// The phone width is the 390px used in the Figma examples (decision 011).
// TODO(step 5): generate this list from the Breakpoint tokens once they're exported.
export const viewports = {
  base: {
    name: 'Layout base (phone, 390)',
    styles: { width: '390px', height: '844px' },
    type: 'mobile',
  },
  md: {
    name: 'Layout md (768)',
    styles: { width: '768px', height: '1024px' },
    type: 'tablet',
  },
  lg: {
    name: 'Layout lg (1024)',
    styles: { width: '1024px', height: '768px' },
    type: 'desktop',
  },
} as const;
