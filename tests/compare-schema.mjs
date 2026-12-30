// Share the validator at release time, keeping installed nodes independent of the website.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../../web-app/src/lib/shared/pdf-compare.ts', import.meta.url);
const target = new URL('../nodes/MorphoPdf/shared/compare-schema.ts', import.meta.url);
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const content = '// Generated from web-app/src/lib/shared/pdf-compare.ts by node tests/compare-schema.mjs --write\n' + read(source);
if (process.argv.includes('--write')) writeFileSync(target, content);
assert.equal(read(target), content, 'Review the comparison contract and run node tests/compare-schema.mjs --write');
console.log('PASS comparison response schema matches the website');
