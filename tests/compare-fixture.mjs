import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const action = { resource: 'documentManagement', operation: 'compare' };

export async function compareRun(items, reply, { typeVersion = 2, continueOnFail = false,
  modulePath = '../dist/nodes/MorphoPdf/MorphoPdf.node.js' } = {}) {
  const { MorphoPdf } = require(modulePath);
  let calls = 0;
  const [rows] = await new MorphoPdf().execute.call({
    getNode: () => ({ name: 'MorphoPDF', typeVersion }),
    getInputData: () => items.map(() => ({ json: {} })),
    getNodeParameter: (name, index, fallback) => ({ ...action, ...items[index] })[name] ?? fallback,
    continueOnFail: () => continueOnFail,
    helpers: {
      assertBinaryData(index, name) {
        assert(Object.hasOwn(items[index].files, name));
        return { fileName: 'personal-name.pdf' };
      },
      getBinaryDataBuffer: async (index, name) => items[index].files[name],
      async prepareBinaryData(buffer, fileName, mimeType) {
        assert.equal(mimeType, 'application/pdf');
        return { data: buffer.toString('base64'), fileName, mimeType };
      },
      async httpRequestWithAuthentication(credential, options) {
        assert.equal(credential, 'morphoPdfApi');
        assert.equal(options.method, 'POST');
        assert.equal(options.url, 'https://api.morphopdf.com/v1/pdf/compare');
        assert.equal(options.disableFollowRedirect, true);
        assert(options.timeout > 115000);
        return reply(options, calls++);
      },
    },
  });
  return rows;
}
