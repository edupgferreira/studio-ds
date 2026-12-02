// Joins class names and skips the falsy ones. Every class it receives is a full literal from a
// lookup table, so Tailwind can see it; never build a class name from parts.
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
