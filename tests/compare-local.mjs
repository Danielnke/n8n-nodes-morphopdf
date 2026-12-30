// Route the installed package to the sibling Next handlers and converter. All inputs are synthetic.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { compareRun } from './compare-fixture.mjs';

const modulePath = resolve(process.argv[2] || '.', 'dist/nodes/MorphoPdf/MorphoPdf.node.js');
const web = new URL('../../web-app/', import.meta.url);
process.chdir(fileURLToPath(web));
const { withHarness } = await import(new URL('scripts/page-numbers/harness.mjs', web));
const { samples } = await import(new URL('scripts/compare/fixture.mjs', web));
const { report, example } = await import(new URL('scripts/compare/inspect.mjs', web));
const [original, revised] = await samples();
const originalUrl = 'https://example.test/a.pdf';
const revisedUrl = 'https://example.test/b.pdf';
const urls = new Map([[originalUrl, original], [revisedUrl, revised]]);
const remote = {
  PublicAddressError: class extends Error {},
  validatePublicUrl(url) { assert(urls.has(url.href)); },
  createPublicResolver: () => url => { assert(urls.has(url.href)); return 'test'; },
  requestPublicFile(url, address) {
    assert.equal(address, 'test');
    const bytes = urls.get(url.href);
    return Object.assign(Readable.from([bytes]), { statusCode: 200,
      headers: { 'content-type': 'application/pdf', 'content-length': String(bytes.length) } });
  },
};

await withHarness(async ({ send, worker }) => worker(async () => {
  for (const inputMethod of ['binary', 'url']) for (const outputType of ['binary', 'url']) {
    const item = { files: { original, revised }, inputMethod, originalUrl, revisedUrl, outputType };
    const [row] = await compareRun([item], async req => {
      const suffix = req.qs ? '?' + new URLSearchParams(req.qs) : '';
      const response = await send(req.body, { headers: req.headers, api: true, suffix });
      return { statusCode: response.status, headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()) };
    }, { modulePath });
    assert.deepEqual(row.pairedItem, { item: 0 });
    assert.equal(row.json.originalPages, 4);
    assert.equal(row.json.revisedPages, 5);
    assert.equal(row.json.pageCount, 5);
    assert.equal(row.json.changedPages, 3);
    assert(row.json.changeCount >= 3);
    let bytes;
    if (outputType === 'binary') {
      assert.equal(row.json.downloadUrl, undefined);
      bytes = Buffer.from(row.binary.data.data, 'base64');
    } else {
      example(row.json);
      const url = new URL(row.json.downloadUrl);
      const result = url.pathname.split('/').pop();
      const res = await send(undefined, { method: 'GET', api: true, result, suffix: '/results/' + result + url.search });
      assert.equal(res.status, 200);
      bytes = Buffer.from(await res.arrayBuffer());
    }
    assert.equal(bytes.length, row.json.outputSize);
    await report(bytes, 5, 'n8n-' + inputMethod + '-' + outputType);
    console.log('PASS Compare PDFs from ' + inputMethod + ' to ' + outputType + ' through n8n, local v1 and converter');
  }
}), '/pdf/compare', remote);
