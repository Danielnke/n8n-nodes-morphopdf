import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const source = Buffer.from('%PDF-1.7\nsynthetic\n%%EOF');
export const pdf = Buffer.from('%PDF-1.7\ninteractive\n%%EOF');
const position = { page: 1, x: 0.1, y: 0.12, width: 0.4, height: 0.05 };
export const blank = { size: 'letter', orientation: 'landscape', pages: 2,
  labels: [{ ...position, y: 0.04, text: 'Registration', bold: true }] };
export const fields = [
  { ...position, name: 'Name', type: 'text', required: true, defaultValue: 'River' },
  { ...position, name: 'Lunch', type: 'checkbox', y: 0.3, width: 0.04, height: 0.03, defaultValue: true },
  { ...position, name: 'Time', type: 'radio', y: 0.4, width: 0.04, height: 0.03, value: 'AM' },
  { ...position, name: 'Time', type: 'radio', y: 0.5, width: 0.04, height: 0.03, value: 'PM', defaultValue: true },
  { ...position, name: 'Size', type: 'dropdown', page: 2, options: ['Small', 'Large'], defaultValue: 'Large' },
];

export async function createFormRun(items, reply, { typeVersion = 2, keepGoing = false, file = source,
  modulePath = '../dist/nodes/MorphoPdf/MorphoPdf.node.js' } = {}) {
  const { MorphoPdf } = require(modulePath);
  const node = new MorphoPdf();
  let calls = 0;
  const base = { resource: 'documentManagement', operation: 'createForm', formFields: fields,
    fileUrl: 'https://example.org/form.pdf', binaryPropertyName: 'template', outputBinaryPropertyName: 'result' };
  const [rows] = await node.execute.call({
    getNode: () => ({ name: 'MorphoPDF', typeVersion }),
    getNodeParameter: (field, i, fallback) => ({ ...base, ...items[i] })[field] ?? fallback,
    getInputData: () => items.map(() => ({ json: {} })),
    continueOnFail: () => keepGoing,
    helpers: {
      assertBinaryData(i, property) {
        assert.equal(property, 'template');
        return { fileName: 'form.pdf' };
      },
      async getBinaryDataBuffer(i, property) { assert.equal(property, 'template'); return file; },
      async prepareBinaryData(data, fileName, mimeType) {
        assert.equal(mimeType, 'application/pdf');
        return { data: data.toString('base64'), mimeType, fileName };
      },
      async httpRequestWithAuthentication(credential, request) {
        assert.equal(credential, 'morphoPdfApi');
        assert.equal(request.url, 'https://api.morphopdf.com/v1/pdf/create-form');
        assert.equal(request.disableFollowRedirect, true);
        assert(request.timeout > 120000);
        return reply(request, calls++);
      },
    },
  });
  return rows;
}
