import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createFormRun, blank, fields, pdf, source } from './form-fixture.mjs';

const require = createRequire(import.meta.url);
const { NodeHelpers } = require('n8n-workflow');
const { MorphoPdf } = require('../dist/nodes/MorphoPdf/MorphoPdf.node.js');
const d = new MorphoPdf().description;
const counts = { pageCount: 2, fieldCount: 4, widgetCount: 5, outputSize: pdf.length };
const downloadUrl = 'https://example.org/result.pdf';
const link = { statusCode: 200, headers: {}, body: { success: true, ...counts, downloadUrl } };
const inline = {
  statusCode: 200, body: pdf, headers: {
    'Content-Type': 'application/pdf', 'X-Field-Count': 4, 'X-Widget-Count': 5, 'X-Page-Count': 2,
    'X-Output-Size': pdf.length,
  },
};

for (const typeVersion of [1, 2]) {
  for (const inputMethod of ['binary', 'url', 'blank']) {
    for (const outputType of ['binary', 'url']) {
      test('Create form v' + typeVersion + ' from ' + inputMethod + ' to ' + outputType, async () => {
        const settings = { resource: 'documentManagement', operation: 'createForm', inputMethod, outputType };
        const visible = d.properties.filter(p => NodeHelpers.displayParameter(settings, p, { typeVersion }, d)).map(p => p.name);
        assert(visible.includes('formFields') && !visible.includes('flattenMode'));
        assert.equal(visible.includes('fileUrl'), inputMethod === 'url');
        assert.equal(visible.includes('binaryPropertyName'), inputMethod === 'binary');
        assert.equal(visible.includes('outputBinaryPropertyName'), outputType === 'binary');
        assert.equal(visible.filter(name => name === 'inputMethod').length, 1);
        const template = inputMethod === 'blank' ? { blank, fields } : fields;
        const items = [template, JSON.stringify(template)].map(formFields => ({ ...settings, formFields }));
        const rows = await createFormRun(items, async request => {
          if (inputMethod === 'binary') {
            const form = await new Response(request.body, { headers: request.headers }).formData();
            assert.deepEqual(JSON.parse(form.get('fields')), fields);
            assert.deepEqual(Buffer.from(await form.get('file').arrayBuffer()), source);
            assert.equal(form.has('url'), false);
          } else if (inputMethod === 'blank') {
            assert.deepEqual(JSON.parse(request.body), { blank, fields });
          } else {
            assert.deepEqual(JSON.parse(request.body), { url: 'https://example.org/form.pdf', fields });
          }
          if (outputType === 'url') return link;
          assert.deepEqual(request.qs, { format: 'binary', delivery: 'inline' });
          return inline;
        }, { typeVersion });
        assert.equal(rows.length, 2);
        for (const [i, row] of rows.entries()) {
          assert.deepEqual(row.pairedItem, { item: i });
          for (const [key, n] of Object.entries(counts)) assert.equal(row.json[key], n);
          if (outputType === 'binary') assert.equal(row.binary.result.data, pdf.toString('base64'));
          else assert.equal(row.json.downloadUrl, downloadUrl);
        }
      });
    }
  }
}

test('Accept a field array as one new A4 page, checking the returned page count', async () => {
  const formFields = [fields[0]];
  const single = { ...counts, fieldCount: 1, widgetCount: 1 };
  const items = [{ inputMethod: 'blank', formFields }];
  const [row] = await createFormRun(items, request => {
    assert.deepEqual(JSON.parse(request.body), {
      blank: { size: 'a4', orientation: 'portrait', pages: 1, labels: [] }, fields: formFields,
    });
    return { ...link, body: { ...link.body, ...single, pageCount: 1 } };
  });
  assert.equal(row.json.pageCount, 1);
  await assert.rejects(createFormRun(items, () => ({ ...link, body: { ...link.body, ...single } })),
    { code: 'INVALID_RESPONSE' });
});

test('Reject missing pages, invalid paper and competing blank design inputs before transport', async () => {
  const designs = [{ blank: { pages: 0 }, fields }, { blank: { size: 'other' }, fields },
    { blank, fields, url: 'invalid' }, { blank: {}, fields }, fields];
  const rows = await createFormRun(designs.map(formFields => ({ inputMethod: 'blank', formFields })),
    () => assert.fail('Unexpected request'), { keepGoing: true });
  assert.deepEqual(rows.map(row => row.json.errorCode), [
    'INVALID_BLANK_FORM', 'INVALID_BLANK_FORM', 'INVALID_BLANK_FORM', 'INVALID_FORM_FIELDS', 'INVALID_FORM_FIELDS',
  ]);
});

const artwork = [
  { type: 'line', page: 1, x: 0.1, y: 0.24, width: 0.7, height: 0.002, color: '#334455' },
  { type: 'label', text: 'Name', fieldIndex: 0, page: 1, x: 0.1, y: 0.01, width: 0.4, height: 0.03 },
];
const constrained = [{ ...fields[0], maxLength: 70, validation: 'email', defaultValue: 'a@example.org' }, ...fields.slice(1)];
for (const inputMethod of ['blank', 'url', 'binary']) {
  test('Preserve artwork and validation for ' + inputMethod, async () => {
    const formFields = { ...(inputMethod === 'blank' && { blank }), fields: constrained, artwork };
    const [row] = await createFormRun([{ inputMethod, formFields }], async request => {
      if (inputMethod === 'binary') {
        const form = await new Response(request.body, { headers: request.headers }).formData();
        assert.deepEqual(JSON.parse(form.get('fields')), constrained);
        assert.deepEqual(JSON.parse(form.get('artwork')), artwork);
      } else {
        const input = inputMethod === 'blank' ? { blank } : { url: 'https://example.org/form.pdf' };
        assert.deepEqual(JSON.parse(request.body), { ...input, fields: constrained, artwork });
      }
      return link;
    });
    assert.equal(row.json.widgetCount, fields.length);
  });
}

test('Reject malformed field rules and artwork locally', async () => {
  const designs = [
    { fields: [{ ...constrained[0], defaultValue: 'invalid' }] },
    { fields: [{ ...fields[0], maxLength: 2 }] },
    { fields, artwork: [{ ...artwork[1], fieldIndex: 9 }] },
    { fields, artwork: [{ ...artwork[0], type: 'image', src: 'https://example.org/a.png' }] },
    { fields, artwork: [{ ...artwork[0], type: 'section', page: 3 }] },
  ];
  const rows = await createFormRun(designs.map(design => ({ inputMethod: 'blank', formFields: { blank, ...design } })),
    () => assert.fail('Unexpected request'), { keepGoing: true });
  assert.deepEqual(rows.map(row => row.json.errorCode), [
    'INVALID_FORM_FIELDS', 'INVALID_FORM_FIELDS', 'INVALID_FORM_FIELDS', 'INVALID_FORM_ARTWORK', 'INVALID_FORM_ARTWORK',
  ]);
});

test('Reject invalid field templates before reading file data or sending any requests', async () => {
  const first = fields[0];
  const bad = ['{private', {}, [], Array(251).fill(first), [first, first], [{ ...first, name: 'a.b' }],
    [{ ...first, x: 1 }], [{ ...first, page: 0 }], [{ ...first, type: 'signature' }], [{ ...first, required: 'false' }],
    [{ ...first, defaultValue: 'A'.repeat(2001) }], [{ ...first, defaultValue: 'soft\u00adhyphen' }], [fields[2]], [fields[2], fields[2]],
    [{ ...fields[4], defaultValue: 'invalid' }], [{ ...first, unexpected: 'private' }]];
  let calls = 0;
  const rows = await createFormRun(bad.map(formFields => ({ formFields })), () => { calls++; }, { keepGoing: true });
  assert.equal(calls, 0);
  assert.equal(rows.length, bad.length);
  rows.forEach((row, i) => {
    assert.equal(row.json.errorCode, 'INVALID_FORM_FIELDS');
    assert(!row.json.error.includes('private'));
    assert.deepEqual(row.pairedItem, { item: i });
  });
});

test('Handle incomplete results, mismatched radio counts, API failures and later successes per item', async () => {
  const failure = { statusCode: 422, headers: {}, body: { error: { code: 'SIGNED_PDF', message: 'Signed PDF' } } };
  const replies = [failure, { ...inline, body: Buffer.alloc(pdf.length) },
    ...[{ 'X-Widget-Count': 4 }, { 'X-Field-Count': 5 }, { 'X-Page-Count': 1 }, { 'X-Download-URL': downloadUrl }]
      .map(headers => ({ ...inline, headers: { ...inline.headers, ...headers } })), inline];
  const rows = await createFormRun(replies.map(() => ({ outputType: 'binary' })), (_, i) => replies[i], { keepGoing: true });
  assert.equal(rows[0].json.errorCode, 'SIGNED_PDF');
  for (const row of rows.slice(1, -1)) assert.equal(row.json.errorCode, 'INVALID_RESPONSE');
  assert(rows.at(-1).binary.result);
  await assert.rejects(createFormRun([{}], () => failure), { code: 'SIGNED_PDF' });
  assert.equal((await createFormRun([{}], () => failure, { typeVersion: 1 }))[0].json.success, false);
  await assert.rejects(createFormRun([{}], () => ({ ...link, body: counts })), { code: 'MISSING_DOWNLOAD_URL' });
});
