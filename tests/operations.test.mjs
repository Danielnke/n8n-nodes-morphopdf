import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { NodeHelpers } = require('n8n-workflow');
const { MorphoPdf } = require('../dist/nodes/MorphoPdf/MorphoPdf.node.js');
const { MorphoPdfApi } = require('../dist/credentials/MorphoPdfApi.credentials.js');
const node = new MorphoPdf();
const hash = input => createHash('sha256').update(input).digest('hex');
const source = Buffer.from('%PDF-1.7\nsynthetic-input\n%%EOF\n');
const file = Buffer.from('%PDF-1.4\nsynthetic-output\n%%EOF\n');
const page = { width: 612, height: 792, rotation: 0 };
const mark = { page: 2, x0: 0, y0: 0.3, x1: 0.98, y1: 1 };
const plan = { version: 1, sourceSha256: hash(source), pages: [page, page], marks: [mark] };
const resource = op => op === 'redact' ? 'securitySigning' : 'documentManagement';
const pdf = { 'Content-Type': 'application/pdf', 'X-Page-Count': '2', 'Content-Length': String(file.length) };
const ocr = { ...pdf, 'X-OCR-Selected-Pages': '2', 'X-OCR-Processed-Pages': '1',
  'X-OCR-Skipped-Pages': '0', 'X-OCR-Unreadable-Pages': '1' };
const redacted = { ...pdf, 'X-Output-Size': String(file.length), 'X-Redacted-Marks': '1',
  'X-Redacted-SHA256': hash(file) };

function run(op, { items = [{}], reply, version = 2, keepGoing = false } = {}) {
  const requests = [];
  const prepared = [];
  const context = {
    getNode: () => ({ name: 'MorphoPDF', typeVersion: version }),
    getNodeParameter(name, i, fallback) {
      const params = { resource: resource(op), operation: op, inputMethod: 'url', outputType: 'url',
        fileUrl: 'https://unused.invalid/', redactionPlan: plan, ...items[i] };
      return Object.hasOwn(params, name) ? params[name] : fallback;
    },
    getInputData: () => items.map(() => ({ json: {} })),
    continueOnFail: () => keepGoing,
    helpers: {
      assertBinaryData(i, name) {
        assert.equal(name, items[i].binaryPropertyName || 'data');
        if (items[i].missing) throw new Error('Missing binary data');
        return { fileName: 'sensitive-name.pdf', mimeType: 'application/octet-stream' };
      },
      getBinaryDataBuffer: async i => items[i].input ?? source,
      async prepareBinaryData(buffer, fileName, mimeType) {
        prepared.push(buffer);
        return { data: buffer.toString('base64'), fileName, mimeType };
      },
      async httpRequestWithAuthentication(credential, options) {
        assert.equal(credential, 'morphoPdfApi');
        requests.push(options);
        if (reply) return reply(options, requests.length);
        return { statusCode: 200, body: file, headers: op === 'ocr' ? ocr : redacted };
      },
    },
  };
  return { output: node.execute.call(context).then(([results]) => results), requests, prepared };
}

test('native n8n field visibility and operation IDs preserve versions 1 and 2', () => {
  const d = node.description;
  assert.deepEqual(d.version, [1, 2]);
  const groups = d.properties.filter(p => p.name === 'operation');
  assert.equal(groups.flatMap(g => g.options).length, 25);
  for (const op of ['ocr', 'redact']) {
    for (const inputMethod of ['url', 'binary']) {
      const fields = { operation: op, resource: resource(op), inputMethod, outputType: inputMethod };
      const visible = d.properties.filter(p => NodeHelpers.displayParameter(fields, p, { typeVersion: 2 }, d));
      assert.deepEqual(visible.map(p => p.name), ['resource', 'operation', 'binaryPropertyName',
        op === 'ocr' ? 'pageRange' : 'redactionPlan', 'outputBinaryPropertyName']);
      assert(visible.find(p => p.name === 'operation').options.some(o => o.value === op));
    }
  }
  assert.equal(new MorphoPdfApi().test.request.url, '/rate-limit-status');
});

for (const op of ['ocr', 'redact']) {
  test(op + ' forces multipart and direct binary output, even with stale URL settings', async () => {
    const items = [{ binaryPropertyName: 'reviewed', outputBinaryPropertyName: 'converted',
      pageRange: '1,2-2', redactionPlan: JSON.stringify(plan) }];
    const { output, requests } = run(op, { items });
    const [item] = await output;
    assert.equal(requests.length, 1);
    const req = requests[0];
    assert.equal(req.method, 'POST');
    assert.equal(req.url, 'https://api.morphopdf.com/v1/pdf/' + op);
    assert.deepEqual(req.qs, { format: 'binary', delivery: 'inline' });
    assert(req.disableFollowRedirect);
    assert(req.timeout > 120000);
    assert.equal(Number(req.headers['Content-Length']), req.body.length);
    const form = await new Response(req.body, { headers: req.headers }).formData();
    assert.deepEqual([...form.keys()], ['file', op === 'ocr' ? 'pageRange' : 'plan']);
    assert.equal(form.get('file').name, 'input.pdf');
    assert.deepEqual(Buffer.from(await form.get('file').arrayBuffer()), source);
    if (op === 'redact') {
      assert.deepEqual(JSON.parse(form.get('plan')), plan);
      assert.equal(item.json.sha256, hash(file));
      assert.equal(item.json.redactedMarks, 1);
    } else {
      assert.equal(form.get('pageRange'), '1,2-2');
      assert.equal(item.json.processedPages, 1);
      assert.equal(item.json.unreadablePages, 1);
    }
    assert.equal(item.json.pageCount, 2);
    assert.equal(item.binary.converted.fileName, op === 'ocr' ? 'searchable.pdf' : 'redacted.pdf');
    assert.equal(item.binary.converted.mimeType, 'application/pdf');
    assert.deepEqual(Buffer.from(item.binary.converted.data, 'base64'), file);
    assert.doesNotMatch(JSON.stringify(item.json), /downloadUrl|expiresIn|sensitive-name|sourceSha256|marks":\[/);
    assert.deepEqual(item.pairedItem, { item: 0 });
  });

  test(op + ' rejects incomplete or inconsistent results before storing binary data', async () => {
    const headers = op === 'ocr' ? ocr : redacted;
    const cases = [
      { 'Content-Type': 'text/plain' }, { 'Content-Length': '999' }, { 'X-Page-Count': '0' },
      { 'X-Download-URL': 'https://invalid.example/' },
      ...(op === 'ocr' ? [{ 'X-OCR-Skipped-Pages': '3' }, { 'X-OCR-Selected-Pages': '' },
        { 'X-OCR-Processed-Pages': '-1' }] : [{ 'X-Redacted-SHA256': hash(source) },
        { 'X-Redacted-Marks': '3' }, { 'X-Page-Count': '3' }, { 'X-Output-Size': undefined }]),
    ];
    for (const change of cases) {
      const result = run(op, { reply: () => ({ statusCode: 200, headers: { ...headers, ...change }, body: file }) });
      await assert.rejects(result.output, { code: 'INVALID_RESPONSE' });
      assert.deepEqual(result.prepared, []);
    }
    for (const body of [Buffer.from('malformed'), file.subarray(0, -6)]) {
      const reply = () => ({ statusCode: 200, headers: { ...headers, 'Content-Length': String(body.length) }, body });
      await assert.rejects(run(op, { reply }).output, { code: 'INVALID_RESPONSE' });
    }
  });

  test(op + ' reports structured API errors and keeps item pairing', async () => {
    const error = { statusCode: 422, headers: { 'content-type': 'application/json' },
      body: Buffer.from(JSON.stringify({ error: { code: 'SIGNED_PDF', message: 'Choose an unsigned file.' },
        meta: { request_id: 'fixture' } })) };
    const success = { statusCode: 200, headers: op === 'ocr' ? ocr : redacted, body: file };
    const result = run(op, { items: [{ missing: true }, {}, {}], keepGoing: true,
      reply: (_, n) => n === 1 ? error : success });
    const records = await result.output;
    assert.deepEqual(records.map(item => item.pairedItem.item), [0, 1, 2]);
    assert.equal(records[1].json.errorCode, 'SIGNED_PDF');
    assert.equal(records[1].json.httpStatus, 422);
    assert.equal(records[1].json.requestId, 'fixture');
    assert(!records[1].binary && records[2].binary.data);
    assert.equal(result.prepared.length, 1);
    await assert.rejects(run(op, { reply: () => error }).output, { code: 'SIGNED_PDF' });
    const [legacy] = await run(op, { reply: () => error, version: 1 }).output;
    assert.equal(legacy.json.success, false);
  });
}

test('Redact rejects stale, unreviewed or out-of-bounds plans locally', async () => {
  const bad = ['invalid', null, {}, { ...plan, version: 2 }, { ...plan, search: 'do not send' },
    { ...plan, sourceSha256: hash(file) }, { ...plan, pages: [{ ...page, rotation: 37 }, page] },
    { ...plan, pages: Array(51).fill(page) }, { ...plan, marks: [] }, { ...plan, marks: Array(501).fill(mark) },
    ...[{ page: 3 }, { x0: -1 }, { y1: 1.2 }, { y0: 1 }, { x1: 0 }, { name: 'unexpected' }]
      .map(change => ({ ...plan, marks: [{ ...mark, ...change }] }))];
  const result = run('redact', { keepGoing: true, items: bad.map(redactionPlan => ({ redactionPlan })) });
  const records = await result.output;
  assert.deepEqual(result.requests, []);
  assert(records.every(item => item.json.errorCode && !item.binary));
  assert.equal(records[5].json.errorCode, 'SOURCE_MISMATCH');
});

test('OCR omits all-pages selection and validates ranges before upload', async () => {
  const result = run('ocr', { keepGoing: true,
    items: ['', 'All', '2-1', '0', '1,', '1.2', '151', '1-1000000'].map(pageRange => ({ pageRange })) });
  const records = await result.output;
  assert.equal(result.requests.length, 2);
  for (const req of result.requests) assert(!req.body.includes('name="pageRange"'));
  assert(records.slice(2).every(item => item.json.errorCode === 'INVALID_PAGE_RANGE'));
});

test('legacy URL outputs retain genuine expiry and binary JSON errors do not produce downloads', async () => {
  const data = { downloadUrl: 'https://example.invalid/test.pdf', urlExpiresAt: '2027-01-01T12:00:00Z' };
  const [item] = await run('rotate', { reply: () => ({ statusCode: 200, body: data, headers: {} }) }).output;
  assert.equal(item.json.downloadUrl, data.downloadUrl);
  assert.equal(item.json.urlExpiresAt, data.urlExpiresAt);
  assert(!item.binary);
  const fail = () => ({ statusCode: 200, headers: { 'Content-Type': 'application/json' },
    body: Buffer.from('{"success":false,"error":{"code":"QUOTA","message":"Stopped"}}') });
  await assert.rejects(run('ocr', { reply: fail }).output, { code: 'QUOTA' });
});
