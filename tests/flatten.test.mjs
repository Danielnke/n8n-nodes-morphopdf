import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { NodeHelpers } = require('n8n-workflow');
const { MorphoPdf } = require('../dist/nodes/MorphoPdf/MorphoPdf.node.js');
const node = new MorphoPdf();
const base = { resource: 'documentManagement', operation: 'flatten' };
const fileUrl = 'https://example.org/form.pdf';
const downloadUrl = 'https://example.org/static.pdf';
const input = Buffer.from('%PDF-1.7\nform\n%%EOF');
const pdf = Buffer.from('%PDF-1.7\nstatic copy\n%%EOF');
const counts = { pageCount: 2, fieldsFlattened: 3, annotationsFlattened: 1, outputSize: pdf.length };

function replyBinary(overrides = {}) {
  return {
    statusCode: 200, body: pdf, headers: {
      'Content-Type': 'application/pdf', 'X-Page-Count': '2', 'X-Fields-Flattened': '3',
      'X-Annotations-Flattened': '1', 'X-Output-Size': pdf.length, ...overrides,
    },
  };
}

function run(params, reply, { version = 2, keepGoing = false } = {}) {
  const requests = [];
  const ctx = {
    getNode: () => ({ name: 'MorphoPDF', typeVersion: version }),
    getInputData: () => params.map(() => ({ json: {} })),
    getNodeParameter: (field, i, fallback) => ({ ...base, fileUrl, ...params[i] })[field] ?? fallback,
    continueOnFail: () => keepGoing,
    helpers: {
      assertBinaryData(i, property) {
        assert.equal(property, 'source');
        return { fileName: 'original.pdf' };
      },
      async getBinaryDataBuffer(i, property) { assert.equal(property, 'source'); return input; },
      async prepareBinaryData(buffer, fileName, mimeType) {
        assert.deepEqual(buffer, pdf);
        return { data: buffer.toString('base64'), fileName, mimeType };
      },
      async httpRequestWithAuthentication(credential, request) {
        assert.equal(credential, 'morphoPdfApi');
        assert.equal(request.url, 'https://api.morphopdf.com/v1/pdf/flatten');
        assert.equal(request.disableFollowRedirect, true);
        assert.ok(request.timeout > 120000);
        requests.push(request);
        return reply(requests.length - 1);
      },
    },
  };
  return { result: node.execute.call(ctx).then(([data]) => data), requests };
}

for (const inputMethod of ['binary', 'url']) {
  for (const outputType of ['binary', 'url']) {
    test('Flatten PDF maps ' + inputMethod + ' to ' + outputType + ' for every mode', async () => {
      const settings = { ...base, inputMethod, outputType, binaryPropertyName: 'source', outputBinaryPropertyName: 'static' };
      const fields = node.description.properties.filter(p =>
        NodeHelpers.displayParameter(settings, p, { typeVersion: 2 }, node.description)).map(p => p.name);
      assert.ok(fields.includes('flattenMode'));
      assert.equal(fields.includes('fileUrl'), inputMethod === 'url');
      assert.equal(fields.includes('binaryPropertyName'), inputMethod === 'binary');
      assert.equal(fields.includes('outputBinaryPropertyName'), outputType === 'binary');
      assert(!fields.includes('numberedPages') && !fields.includes('watermarkType'));
      const modes = ['all', 'forms', 'annotations'];
      const { requests, result } = run(modes.map((mode, i) => ({ ...settings, ...(i && { flattenMode: mode }) })), i => {
        const fieldsFlattened = i === 2 ? 0 : 3;
        const annotationsFlattened = i === 1 ? 0 : 1;
        if (outputType === 'binary') return replyBinary({
          'X-Fields-Flattened': fieldsFlattened, 'X-Annotations-Flattened': annotationsFlattened,
        });
        return { statusCode: 200, headers: {}, body: { success: true, downloadUrl, ...counts, fieldsFlattened, annotationsFlattened } };
      });
      const rows = await result;
      assert.equal(requests.length, 3);
      for (const [i, item] of rows.entries()) {
        assert.deepEqual(item.pairedItem, { item: i });
        assert.equal(item.json.fieldsFlattened, i === 2 ? 0 : 3);
        assert.equal(item.json.annotationsFlattened, i === 1 ? 0 : 1);
        assert.equal(item.json.pageCount, 2);
        const request = requests[i];
        if (inputMethod === 'url') assert.deepEqual(JSON.parse(request.body), { url: fileUrl, mode: modes[i] });
        else {
          const form = await new Response(request.body, { headers: request.headers }).formData();
          assert.equal(form.get('mode'), modes[i]);
          assert.deepEqual(Buffer.from(await form.get('file').arrayBuffer()), input);
          assert.equal(form.has('url'), false);
        }
        if (outputType === 'url') {
          assert.equal(item.json.downloadUrl, downloadUrl);
          assert.equal(item.binary, undefined);
        } else {
          assert.deepEqual(request.qs, { format: 'binary', delivery: 'inline' });
          assert.equal(item.binary.static.mimeType, 'application/pdf');
          assert.equal(item.json.downloadUrl, undefined);
        }
      }
    });
  }
}

test('Flatten rejects bad settings before any request, incomplete files and mismatched receipts per item', async () => {
  const denied = { statusCode: 422, headers: {}, body: { error: { code: 'NOTHING_TO_FLATTEN', message: 'Nothing to flatten' } } };
  const broken = [
    denied, replyBinary({ 'X-Fields-Flattened': '10000' }), replyBinary({ 'X-Page-Count': '0' }), replyBinary({ 'X-Output-Size': '2' }),
    replyBinary({ 'X-Fields-Flattened': '-1' }), replyBinary({ 'X-Annotations-Flattened': 'bad' }),
    replyBinary({ 'X-Download-URL': downloadUrl }), { ...replyBinary(), body: Buffer.alloc(pdf.length) },
    replyBinary(), replyBinary(),
  ];
  const params = [{ flattenMode: 'bogus' }, ...broken.map((_, i) =>
    ({ outputType: 'binary', ...(i === broken.length - 2 && { flattenMode: 'forms' }) }))];
  const { requests, result } = run(params, i => broken[i], { keepGoing: true });
  const rows = await result;
  assert.equal(requests.length, broken.length);
  assert.deepEqual(rows.map(item => item.pairedItem.item), params.map((_, i) => i));
  assert.equal(rows[0].json.errorCode, 'INVALID_FLATTEN_OPTIONS');
  assert.equal(rows[1].json.errorCode, 'NOTHING_TO_FLATTEN');
  for (const row of rows.slice(2, -1)) assert.equal(row.json.errorCode, 'INVALID_RESPONSE');
  assert.ok(rows.at(-1).binary.data);
  await assert.rejects(run([{}], () => denied).result, { code: 'NOTHING_TO_FLATTEN' });
  const [legacy] = await run([{}], () => denied, { version: 1 }).result;
  assert.equal(legacy.json.success, false);
  await assert.rejects(run([{}], () => ({ statusCode: 200, headers: {}, body: counts })).result, { code: 'MISSING_DOWNLOAD_URL' });
});

test('Saved version 1 node retains selective flattening with binary output', async () => {
  const [item] = await run([{ inputMethod: 'binary', binaryPropertyName: 'source', outputType: 'binary', flattenMode: 'forms' }],
    () => replyBinary({ 'X-Annotations-Flattened': '0' }), { version: 1 }).result;
  assert.equal(item.json.fieldsFlattened, 3);
  assert.equal(item.json.annotationsFlattened, 0);
  assert.equal(item.binary.data.mimeType, 'application/pdf');
});
