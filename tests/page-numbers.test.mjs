import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { MorphoPdf } = require('../dist/nodes/MorphoPdf/MorphoPdf.node.js');
const { NodeHelpers } = require('n8n-workflow');
const node = new MorphoPdf();
const source = Buffer.from('%PDF-1.7\nsource\n%%EOF');
const numbered = Buffer.from('%PDF-1.7\nresult\n%%EOF');
const base = { resource: 'documentManagement', operation: 'addPageNumbers' };
const pdfUrl = 'https://example.org/report.pdf';
const downloadUrl = 'https://example.org/numbered.pdf';
const success = {
  statusCode: 200, body: numbered, headers: {
    'Content-Type': 'application/pdf', 'X-Pages-Numbered': '3', 'X-Adjusted-Pages': '0',
    'X-Output-Size': String(numbered.length), 'X-Page-Count': '5',
  },
};

function run(settings, reply, version = 2, keepGoing = false) {
  const requests = [];
  const context = {
    getNode: () => ({ name: 'MorphoPDF', typeVersion: version }),
    getNodeParameter(name, i, fallback) {
      const params = { ...base, fileUrl: pdfUrl, ...settings[i] };
      return params[name] ?? fallback;
    },
    getInputData: () => settings.map(() => ({ json: {} })),
    continueOnFail: () => keepGoing,
    helpers: {
      assertBinaryData(i, name) {
        assert.equal(name, 'original');
        return { fileName: 'report.pdf' };
      },
      async getBinaryDataBuffer() { return source; },
      async prepareBinaryData(bytes, fileName, mimeType) {
        assert.deepEqual(bytes, numbered);
        return { data: bytes.toString('base64'), fileName, mimeType };
      },
      async httpRequestWithAuthentication(credential, request) {
        assert.equal(credential, 'morphoPdfApi');
        assert.equal(request.url, 'https://api.morphopdf.com/v1/pdf/page-numbers');
        assert.equal(request.disableFollowRedirect, true);
        requests.push(request);
        return reply(requests.length - 1);
      },
    },
  };
  return { requests, result: node.execute.call(context).then(([items]) => items) };
}

for (const inputMethod of ['binary', 'url']) {
  for (const outputType of ['binary', 'url']) {
    test('Add Page Numbers from ' + inputMethod + ' to ' + outputType, async () => {
      const params = { ...base, inputMethod, outputType, numberedPages: '2-3,5', numberFormat: 'page-of-total',
        numberPosition: 'top-right', startNumber: 9, skipFirstPage: true, mirrorEvenPages: true,
        numberAppearance: { font: 'mono', marginX: 0, marginY: 12, color: '#143569', fontSize: 15, opacity: 0.6,
          url: 'https://ignored.invalid' }, binaryPropertyName: 'original', outputBinaryPropertyName: 'numbered' };
      const visible = node.description.properties.filter(p =>
        NodeHelpers.displayParameter(params, p, { typeVersion: 2 }, node.description)).map(p => p.name);
      assert(visible.includes('numberAppearance') && visible.includes('numberedPages'));
      assert.equal(visible.includes('binaryPropertyName'), inputMethod === 'binary');
      assert.equal(visible.includes('fileUrl'), inputMethod === 'url');
      assert.equal(visible.includes('outputBinaryPropertyName'), outputType === 'binary');
      assert(!visible.includes('pageNumbers') && !visible.includes('watermarkType'));
      const { requests, result } = run([params], () => outputType === 'binary' ? success : {
        statusCode: 200, headers: {}, body: { success: true, pageCount: 5, pagesNumbered: 3, downloadUrl, adjustedPages: 0, outputSize: numbered.length },
      });
      const [item] = await result;
      assert.deepEqual(item.pairedItem, { item: 0 });
      assert.equal(requests.length, 1);
      assert.deepEqual([item.json.pageCount, item.json.pagesNumbered, item.json.adjustedPages, item.json.outputSize],
        [5, 3, 0, numbered.length]);
      const [request] = requests;
      assert.ok(request.timeout > 120000);
      const expected = { numberFormat: 'page-of-total', position: 'top-right', startNumber: 9, pages: '2-3,5',
        skipFirstPage: true, mirrorEvenPages: true, font: 'mono', marginX: 0, marginY: 12, color: '#143569', fontSize: 15, opacity: 0.6 };
      if (inputMethod === 'binary') {
        const form = await new Response(request.body, { headers: request.headers }).formData();
        assert.deepEqual(JSON.parse(form.get('options')), expected);
        assert.deepEqual(Buffer.from(await form.get('file').arrayBuffer()), source);
        assert.equal(form.has('url'), false);
      } else assert.deepEqual(JSON.parse(request.body), { url: pdfUrl, options: expected });
      if (outputType === 'binary') {
        assert.deepEqual(request.qs, { delivery: 'inline', format: 'binary' });
        assert.equal(item.json.metadata['x-pages-numbered'], '3');
        assert.equal(item.binary.numbered.mimeType, 'application/pdf');
      } else {
        assert.equal(item.json.downloadUrl, downloadUrl);
        assert.equal(item.json.pagesNumbered, 3);
        assert.equal(item.binary, undefined);
      }
    });
  }
}

test('Numbering handles invalid ranges and truncated downloads per item', async () => {
  const invalid = { statusCode: 400, headers: {}, body: { error: { code: 'INVALID_PAGE_RANGE', message: 'Check the range.' } } };
  const inputs = Array.from({ length: 3 }, () => ({ outputType: 'binary' }));
  const { result, requests } = run(inputs, i => [invalid, { ...success, body: numbered.subarray(0, 8) }, success][i], 2, true);
  const rows = await result;
  assert.deepEqual(rows.map(item => item.pairedItem.item), [0, 1, 2]);
  assert.equal(rows[0].json.errorCode, 'INVALID_PAGE_RANGE');
  assert.equal(rows[1].json.errorCode, 'INVALID_RESPONSE');
  assert(rows[2].binary.data);
  assert.deepEqual(JSON.parse(requests[0].body).options, { numberFormat: 'number', position: 'bottom-center',
    startNumber: 1, pages: 'all', skipFirstPage: false, mirrorEvenPages: false });
  await assert.rejects(run([{}], () => invalid).result, { code: 'INVALID_PAGE_RANGE' });
  const [legacy] = await run([{}], () => invalid, 1).result;
  assert.equal(legacy.json.success, false);
});

test('Numbering rejects unsupported file settings, bad page counts and unexpected links', async () => {
  for (const settings of [{ inputMethod: 'other' }, { outputType: 'pdf' }]) {
    const { requests, result } = run([settings], () => success);
    await assert.rejects(result, { code: 'INVALID_PAGE_NUMBER_OPTIONS' });
    assert.equal(requests.length, 0);
  }
  for (const bad of [{ 'X-Pages-Numbered': '0' }, { 'X-Pages-Numbered': '6' }, { 'X-Adjusted-Pages': '4' },
    { 'X-Output-Size': '3' }, { 'X-Adjusted-Pages': '-1' }, { 'X-Download-URL': downloadUrl }]) {
    const reply = { ...success, headers: { ...success.headers, ...bad } };
    await assert.rejects(run([{ outputType: 'binary' }], () => reply).result, { code: 'INVALID_RESPONSE' });
  }
  const partial = { statusCode: 200, headers: {}, body: { downloadUrl, pageCount: 5, pagesNumbered: 1 } };
  await assert.rejects(run([{}], () => partial).result, { code: 'INVALID_RESPONSE' });
});

test('Saved version 1 node supports numbering a PDF without changing the binary field', async () => {
  const [item] = await run([{ inputMethod: 'binary', binaryPropertyName: 'original', outputType: 'binary' }],
    () => success, 1).result;
  assert.equal(item.json.pagesNumbered, 3);
  assert.equal(item.json.adjustedPages, 0);
  assert.equal(item.binary.data.mimeType, 'application/pdf');
});
