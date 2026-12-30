// Exercise the locally packed action against the sibling web-app checkout, without network calls.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFormRun, fields, blank } from './form-fixture.mjs';

const modulePath = resolve(process.argv[2] || '.', 'dist/nodes/MorphoPdf/MorphoPdf.node.js');
const web = new URL('../../web-app/', import.meta.url);
process.chdir(fileURLToPath(web));
const { PDFDocument } = createRequire(web)('pdf-lib');
const { withHarness } = await import(new URL('scripts/page-numbers/harness.mjs', web));
const doc = await PDFDocument.create();
doc.addPage([612, 792]);
doc.addPage([612, 792]);
const file = Buffer.from(await doc.save());

await withHarness(async ({ send, worker }) => worker(async () => {
  for (const inputMethod of ['binary', 'blank']) for (const outputType of ['binary', 'url']) {
    const artwork = [
      { type: 'section', x: 0.06, y: 0.02, width: 0.74, height: 0.08, page: 1, color: '#dae5fc' },
      { type: 'line', x: 0.06, y: 0.19, width: 0.74, height: 0.003, page: 1 },
      { type: 'label', fieldIndex: 4, x: 0.1, y: 0.02, width: 0.5, height: 0.04, text: 'Select size', page: 2 },
    ];
    const formFields = { ...(inputMethod === 'blank' && { blank }), artwork,
      fields: [{ ...fields[0], maxLength: 35 }, ...fields.slice(1)] };
    const [row] = await createFormRun([{ inputMethod, formFields, outputType }], async req => {
      const suffix = req.qs ? '?' + new URLSearchParams(req.qs) : '';
      const response = await send(req.body, { headers: req.headers, api: true, suffix });
      return { statusCode: response.status, headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()) };
    }, { modulePath, file });
    assert.equal(row.json.fieldCount, 4);
    assert.equal(row.json.widgetCount, 5);
    let bytes;
    if (outputType === 'binary') bytes = Buffer.from(row.binary.result.data, 'base64');
    else {
      const url = new URL(row.json.downloadUrl);
      const result = url.pathname.split('/').pop();
      const response = await send(undefined, { method: 'GET', api: true, result, suffix: '/results/' + result + url.search });
      assert.equal(response.status, 200);
      bytes = Buffer.from(await response.arrayBuffer());
    }
    const reopened = await PDFDocument.load(bytes);
    assert.equal(reopened.getPageCount(), 2);
    assert.equal(reopened.getPage(0).getWidth(), inputMethod === 'blank' ? 792 : 612);
    const form = reopened.getForm();
    assert.equal(form.getTextField('Name').getText(), 'River');
    assert.equal(form.getTextField('Name').getMaxLength(), 35);
    assert(form.getCheckBox('Lunch').isChecked());
    assert.equal(form.getRadioGroup('Time').getSelected(), 'PM');
    assert.deepEqual(form.getDropdown('Size').getSelected(), ['Large']);
    console.log('PASS node ' + inputMethod + ', local API and worker, saved ' + outputType + ' output with all four field types');
  }
}), '/pdf/create-form');
