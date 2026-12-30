// Run separately from browser fixtures after building both repos. The destination
// is always loopback, with a temporary credential accepted only by the fixture.
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import { compareRun } from './compare-fixture.mjs';

const modulePath = resolve(process.argv[2] || '.', 'dist/nodes/MorphoPdf/MorphoPdf.node.js');
const web = new URL('../../web-app/', import.meta.url);
process.chdir(fileURLToPath(web));
const { driveFixture, site } = await import(new URL('scripts/drive-browser-fixture.mjs', web));
const { samples } = await import(new URL('scripts/compare/fixture.mjs', web));
const { report } = await import(new URL('scripts/compare/inspect.mjs', web));
assert.equal(site, 'http://127.0.0.1:39831');
const [original, revised] = await samples();
const app = await driveFixture();
try {
  await app.start(false);
  const item = { files: { original, revised }, inputMethod: 'binary', outputType: 'binary' };
  const [output] = await compareRun([item], options => new Promise((resolve, reject) => {
    const route = new URL(options.url);
    const headers = { ...options.headers, host: route.host, authorization: 'Bearer ' + app.master };
    const req = request(site + route.pathname + '?' + new URLSearchParams(options.qs), {
      method: options.method, headers, signal: AbortSignal.timeout(options.timeout),
    }, res => {
      buffer(res).then(body => resolve({ body, statusCode: res.statusCode, headers: res.headers }), reject);
    });
    req.on('error', reject);
    req.end(options.body);
  }), { modulePath });
  const bytes = Buffer.from(output.binary.data.data, 'base64');
  assert.equal(output.json.originalPages, 4);
  assert.equal(output.json.revisedPages, 5);
  assert.equal(output.json.changedPages, 3);
  assert.equal(output.json.changeCount, 3);
  assert.equal(output.json.outputSize, bytes.length);
  assert.equal(output.json.downloadUrl, undefined);
  await report(bytes, 5);
  app.verify();
  console.log('PASS ordered n8n multipart upload and inline PDF via loopback HTTP, Next middleware and v1 endpoint');
} finally {
  await app.close();
}
