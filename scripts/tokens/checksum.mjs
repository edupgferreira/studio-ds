// Prints the length and checksum of an exported file, to compare with the `bytes` and `sum`
// the Figma export script returns. A match proves the file was copied across byte for byte.
// Usage: node scripts/tokens/checksum.mjs <file.ndjson>
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/tokens/checksum.mjs <file.ndjson>');
  process.exit(1);
}
const text = fs.readFileSync(file, 'utf8').replace(/\n$/, '');
let sum = 5381;
for (let i = 0; i < text.length; i++) sum = ((sum * 33) ^ text.charCodeAt(i)) >>> 0;
console.log(`${file}: bytes ${text.length}, sum ${sum}`);
