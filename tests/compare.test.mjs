import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { action, compareRun } from './compare-fixture.mjs';

const require = createRequire(import.meta.url);
const { MorphoPdf } = require('../dist/nodes/MorphoPdf/MorphoPdf.node.js');
const { NodeHelpers } = require('n8n-workflow');
const description = new MorphoPdf().description;
const file = value => Buffer.from('%PDF-1.7\n' + value + '\n%%EOF');
const report = file('comparison');
const inline = { statusCode: 200, headers: { 'Content-Type': 'application/pdf',
  'X-Page-Count': '2', 'X-Changed-Pages': '1', 'X-Original-Pages': '1', 'X-Revised-Pages': '2',
  'X-Change-Count': '1', 'X-Output-Size': String(report.length) }, body: report };
const pairs = [
  { original: 1, revised: 1, status: 'unchanged', regions: [] },
  { original: null, revised: 2, status: 'added', regions: [
    { kind: 'added', original: null, revised: { x: 0, y: 0, width: 1, height: 1 } },
  ] },
];
const counts = { originalPages: 1, revisedPages: 2, pageCount: 2, changedPages: 1, changeCount: 1, outputSize: report.length };
const link = { statusCode: 200, headers: {}, body: { success: true, ...counts, pairs,
  downloadUrl: 'https://example.org/report.pdf' } };
const inputs = i => ({ originalUrl: 'https://example.org/a,' + i + '.pdf', revisedUrl: 'https://example.org/b' + i + '.pdf',
  originalBinaryProperty: 'before', revisedBinaryProperty: 'after',
  files: { before: file('a' + i), after: file('b' + i) }, outputBinaryPropertyName: 'review' });

for (const typeVersion of [1, 2]) for (const inputMethod of ['url', 'binary']) for (const outputType of ['url', 'binary']) {
  test('Compare PDFs v' + typeVersion + ' from ' + inputMethod + ' to ' + outputType, async () => {
    const params = { ...action, inputMethod, outputType };
    const visible = description.properties.filter(p => NodeHelpers.displayParameter(params, p, { typeVersion }, description));
    const sources = inputMethod === 'url' ? ['originalUrl', 'revisedUrl'] : ['originalBinaryProperty', 'revisedBinaryProperty'];
    assert.deepEqual(visible.map(p => p.name), ['resource', 'operation', 'inputMethod', ...sources,
      'outputType', ...(outputType === 'binary' ? ['outputBinaryPropertyName'] : [])]);
    const items = [0, 1].map(i => ({ ...params, ...inputs(i) }));
    const rows = await compareRun(items, async (request, index) => {
      const item = items[index];
      if (inputMethod === 'url') {
        assert.deepEqual(JSON.parse(request.body), { urls: [item.originalUrl, item.revisedUrl] });
      } else {
        const form = await new Response(request.body, { headers: request.headers }).formData();
        assert.deepEqual([...form.keys()], ['files', 'files']);
        const files = form.getAll('files');
        assert.deepEqual(files.map(f => f.name), ['original.pdf', 'revised.pdf']);
        assert.deepEqual(await Promise.all(files.map(async f => Buffer.from(await f.arrayBuffer()))),
          [item.files.before, item.files.after]);
      }
      if (outputType === 'url') return link;
      assert.deepEqual(request.qs, { format: 'binary', delivery: 'inline' });
      return inline;
    }, { typeVersion });
    assert.equal(rows.length, 2);
    for (const [i, row] of rows.entries()) {
      assert.deepEqual(row.pairedItem, { item: i });
      for (const [field, value] of Object.entries(counts)) assert.equal(row.json[field], value);
      if (outputType === 'binary') assert.equal(row.binary.review.data, report.toString('base64'));
      else assert.deepEqual(row.json.pairs, pairs);
    }
  });
}

test('Compare PDFs rejects ambiguous inputs per item and keeps later items paired', async () => {
  const base = inputs(0);
  const bad = [{ originalUrl: '' }, { revisedUrl: 'file:///draft.pdf' }, { originalUrl: 'https://user:secret@example.org/' },
    { inputMethod: 'binary', revisedBinaryProperty: 'before' },
    { inputMethod: 'binary', files: { ...base.files, after: Buffer.from('not a PDF') } }, { inputMethod: 'blank' }];
  let calls = 0;
  const results = await compareRun([...bad.map(p => ({ ...base, ...p })), base], () => {
    calls++;
    return link;
  }, { continueOnFail: true });
  assert.equal(calls, 1);
  for (const [i, row] of results.entries()) {
    assert.deepEqual(row.pairedItem, { item: i });
    if (i < bad.length) {
      assert.equal(row.json.errorCode, 'INVALID_COMPARE_INPUT');
      assert(!JSON.stringify(row).includes('secret'));
    } else assert.equal(row.json.changeCount, 1);
  }
  const [v1] = await compareRun([{}], assert.fail, { typeVersion: 1 });
  assert.equal(v1.json.success, false);
});

test('Compare PDFs validates report size, summary counts and page correspondence', async () => {
  const base = inputs(0);
  for (const headers of [{ 'X-Output-Size': '2' }, { 'X-Changed-Pages': '0' }, { 'X-Original-Pages': '0' },
    { 'X-Change-Count': '1000' }, { 'X-Revised-Pages': '3' }, { 'X-Download-URL': 'private' }]) {
    await assert.rejects(compareRun([{ ...base, outputType: 'binary' }], () => ({
      ...inline, headers: { ...inline.headers, ...headers },
    })), { code: 'INVALID_RESPONSE' });
  }
  for (const values of [{ changeCount: 0 }, { pairs: [pairs[1]] }, { pairs: [pairs[0], pairs[0]] }]) {
    await assert.rejects(compareRun([base], () => ({ ...link, body: { ...link.body, ...values } })),
      { code: 'INVALID_RESPONSE' });
  }
  const [same] = await compareRun([base], () => ({ ...link, body: { ...link.body, revisedPages: 1,
    changeCount: 0, changedPages: 0, pageCount: 1, pairs: [pairs[0]] } }));
  assert.equal(same.json.changeCount, 0);
});
