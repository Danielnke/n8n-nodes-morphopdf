// Keep the standalone npm package independent from the website at runtime.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../../web-app/src/lib/shared/pdf-form.ts', import.meta.url);
const target = new URL('../nodes/MorphoPdf/shared/form-schema.ts', import.meta.url);
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const schema = read(source);
const start = schema.indexOf('export interface CreateFormOptions');
const end = schema.indexOf('export const MAX_FORM_FIELDS');
assert(start > 0 && end > start);
const content = '// Generated from web-app/src/lib/shared/pdf-form.ts by node tests/form-schema.mjs --write\n' +
  schema.slice(0, start) + schema.slice(end);
if (process.argv.includes('--write')) writeFileSync(target, content);
assert.equal(read(target), content, 'Refresh the form contract using node tests/form-schema.mjs --write');
console.log('PASS web, v1 and node field validation match');
