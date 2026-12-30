// Compare against an unpacked, trusted copy of the preceding npm release.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { NodeHelpers } = require('n8n-workflow');

function nodeAt(dir) {
  const manifest = JSON.parse(readFileSync(resolve(dir, 'package.json')));
  const node = new (require(resolve(dir, manifest.n8n.nodes[0])).MorphoPdf)();
  const credential = new (require(resolve(dir, manifest.n8n.credentials[0])).MorphoPdfApi)();
  return { manifest, node, credential: { ...credential } };
}

const old = nodeAt(process.argv[2]);
const next = nodeAt(process.argv[3] || '.');
assert.equal(old.manifest.version, '1.6.0');
assert.deepEqual(old.manifest.n8n, next.manifest.n8n);
assert.deepEqual(old.credential, next.credential);
assert.deepEqual(old.node.description.version, next.node.description.version);
assert.equal(old.node.description.name, next.node.description.name);

function controls(node, params, typeVersion) {
  const d = node.description;
  return d.properties.filter(field => NodeHelpers.displayParameter(params, field, { typeVersion }, d))
    .map(({ name, type, required, default: initial, options }) => ({
      name, type, required, initial,
      options: options?.filter(o => name !== 'operation' || o.value !== 'compare').map(o => o.value ?? o.name),
    }));
}

let combinations = 0;
for (const group of old.node.description.properties.filter(p => p.name === 'operation')) {
  const resource = group.displayOptions.show.resource[0];
  for (const { value: operation } of group.options) {
    for (const typeVersion of [1, 2]) {
      for (const inputMethod of operation === 'createForm' ? ['binary', 'url', 'blank'] : ['binary', 'url']) {
        for (const outputType of ['binary', 'url']) {
          for (const excelMode of operation === 'pdfToExcel' ? ['detect', 'convert'] : [undefined]) {
            const params = { resource, operation, inputMethod, outputType, excelMode };
            assert.deepEqual(controls(next.node, params, typeVersion), controls(old.node, params, typeVersion),
              JSON.stringify({ typeVersion, ...params }));
            combinations++;
          }
        }
      }
    }
  }
}
assert.equal(combinations, 236);
console.log('PASS credentials, node identity and ' + combinations + ' saved workflow field combinations.');
