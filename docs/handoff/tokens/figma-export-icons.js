// READ-ONLY export of the icon library: Studio DS – Icons & Media (key USzxlnwDtPdVNDUKOAE3YL).
// Run it with the Figma MCP `use_figma` tool. It never writes to Figma.
//
// It lists every 24px icon on the "Icon library" page with its Lucide component name (taken from
// the description, "Lucide · lucide-react: <CircleDot />"), and exports the custom icons (pix, linkedin and instagram) as SVG.
// Save the result as docs/handoff/tokens/icons.json (names and components) and each SVG as
// docs/handoff/icons/<name>.svg, then check them with scripts/tokens/checksum.mjs.
const page = await figma.getNodeByIdAsync('1:32');
await figma.setCurrentPageAsync(page);
const icons = page
  .findAllWithCriteria({ types: ['COMPONENT'] })
  .filter((c) => c.parent.type !== 'COMPONENT_SET' && c.width === 24);

const lucide = [];
const custom = [];
for (const c of icons) {
  const m = /<(\w+)\s*\/>/.exec((c.description || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
  if (m) lucide.push({ name: c.name, component: m[1] });
  else custom.push({ name: c.name, description: c.description, svg: await c.exportAsync({ format: 'SVG_STRING' }) });
}
return { lucideCount: lucide.length, lucide, custom };
