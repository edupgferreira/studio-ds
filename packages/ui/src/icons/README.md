# Custom icons

Icons that aren’t in Lucide (Custom / Brands in the Figma library, Pix, LinkedIn and Instagram). Each one is a React component with the same `size` and `color` props as `lucide-react`, decorative unless it is labelled. Its paths are the SVG exported from Figma (`docs/handoff/icons`), and a test keeps them equal.

Social icons are outlined, in a 20px frame with a 2px stroke (decision 096); a network added later follows the same style. The strokes are drawn as filled paths, so these icons have no `strokeWidth` prop. The LinkedIn letters come from Tabler Icons (MIT).
