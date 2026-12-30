// Run an npm tarball inside an ephemeral n8n installation. No workspace workflows are changed.
import assert from 'node:assert/strict';
import { blank, fields } from './form-fixture.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const live = process.argv.includes('--live');
const pageTools = live && process.argv.includes('--page-tools');
const forms = live && process.argv.includes('--forms');
const compare = live && process.argv.includes('--compare');
assert([forms, pageTools, compare].filter(Boolean).length <= 1, 'Run each live suite separately');
const key = live ? process.env.MORPHOPDF_API_KEY : 'offline-fixture';
assert(key, 'Set MORPHOPDF_API_KEY for the live synthetic test');
const packagePath = resolve(process.argv[2]);
const python = process.env.PYTHON || 'python3';
mkdirSync('tmp', { recursive: true });
const dir = mkdtempSync(resolve('tmp', live ? 'live-' : 'offline-'));
const runPython = action => execFileSync(python, ['-B', compare ? 'tests/compare-workflow.py' : forms ? 'tests/form-workflow.py' : pageTools ? 'tests/page-tools.py' : 'tests/scan.py', action, dir],
  { stdio: 'inherit', windowsHide: true, env: { ...process.env, MORPHOPDF_API_KEY: '' } });
runPython('fixture');
const inputName = compare ? 'original.pdf' : forms ? 'source.pdf' : pageTools ? 'packet.pdf' : 'scan.pdf';
const source = readFileSync(resolve(dir, inputName));
const plan = {
  version: 1,
  sourceSha256: live ? createHash('sha256').update(source).digest('hex') : '0'.repeat(64),
  pages: Array.from({ length: 2 }, () => ({ width: 612, height: 792, rotation: 0 })),
  marks: [{ page: 1, x0: 0.04, y0: 0.2, x1: 0.96, y1: 0.35 }],
};
const id = 'MorphoFixture001';
const credentials = [{ id, name: 'Synthetic key', type: 'morphoPdfApi', data: { apiKey: key } }];
const nodes = [];
const connections = {};
function add(name, type, typeVersion, parameters = {}, extra = {}) {
  const prev = nodes.at(-1);
  if (prev) connections[prev.name] = { main: [[{ node: name, type: 'main', index: 0 }]] };
  nodes.push({ id: String(nodes.length + 1), name, type, typeVersion,
    position: [nodes.length * 250, 0], parameters, ...extra });
}
const read = name => add(name, 'n8n-nodes-base.readWriteFile', 1, {
  operation: 'read', fileSelector: '/files/' + inputName, options: { dataPropertyName: 'source' },
});
const save = name => add('Save ' + name, 'n8n-nodes-base.readWriteFile', 1, {
  operation: 'write', fileName: '/files/' + name + '.pdf', dataPropertyName: 'result', options: {},
});
function action(name, operation, fields = {}) {
  add(name, 'n8n-nodes-morphopdf.morphoPdf', 2, {
    resource: operation === 'redact' ? 'securitySigning' : 'documentManagement',
    operation, binaryPropertyName: 'source', outputBinaryPropertyName: 'result', ...fields,
  }, { credentials: { morphoPdfApi: { id, name: 'Synthetic key' } },
    ...(!live && { onError: 'continueRegularOutput' }) });
}
add('Start', 'n8n-nodes-base.manualTrigger', 1);
const binary = { inputMethod: 'binary', outputType: 'binary' };
if (compare) {
  const sides = ['original', 'revised'];
  for (const side of sides) {
    add(side, 'n8n-nodes-base.readWriteFile', 1, {
      operation: 'read', fileSelector: '/files/' + side + '.pdf', options: { dataPropertyName: side },
    });
  }
  add('Pair files', 'n8n-nodes-base.merge', 3, { mode: 'combine', combineBy: 'combineByPosition', options: {} });
  connections.Start.main = [sides.map(node => ({ node, type: 'main', index: 0 }))];
  sides.forEach((name, index) => {
    connections[name].main = [[{ node: 'Pair files', type: 'main', index }]];
  });
  action('Compare revisions', 'compare', { ...binary, originalBinaryProperty: 'original', revisedBinaryProperty: 'revised' });
  save('comparison');
} else if (forms) {
  const design = {
    fields: [{ ...fields[0], maxLength: 35 }, ...fields.slice(1)],
    artwork: [
      { type: 'line', x: 0.06, y: 0.2, width: 0.74, height: 0.003, page: 1 },
      { type: 'label', fieldIndex: 4, x: 0.1, y: 0.02, width: 0.5, height: 0.04, text: 'Select size', page: 2 },
    ],
  };
  action('Build blank form', 'createForm', { inputMethod: 'blank', outputType: 'binary',
    formFields: JSON.stringify({ ...design, blank }) });
  save('registration');
  read('Read template');
  action('Make source interactive', 'createForm', { ...binary, formFields: JSON.stringify(design) });
  save('existing');
} else if (pageTools) {
  read('Read packet');
  action('Number selected pages', 'addPageNumbers', {
    ...binary, numberedPages: '1-3', skipFirstPage: true, startNumber: 7, numberFormat: 'page-of-total',
    numberPosition: 'bottom-right', mirrorEvenPages: true, numberAppearance: { color: '#193677', fontSize: 13 },
  });
  save('numbered');
  action('Freeze numbered copy', 'flatten', { ...binary, binaryPropertyName: 'result', flattenMode: 'all' });
  save('combined');
  for (const [mode, file] of [['forms', 'fields'], ['annotations', 'markup']]) {
    read('Read packet for ' + mode);
    action('Flatten ' + mode, 'flatten', { ...binary, flattenMode: mode });
    save(file);
  }
} else {
  read('Read original');
  action('Recognize', 'ocr', { pageRange: live ? '1' : '4-1' });
  if (live) save('ocr');
  read('Read reviewed copy');
  action('Remove reviewed area', 'redact', { redactionPlan: JSON.stringify(plan) });
  if (live) {
    save('redacted');
    action('Check remaining text', 'ocr', { binaryPropertyName: 'result' });
    save('rechecked');
  } else {
    read('Read form');
    action('Reject duplicate comparison input', 'compare', { ...binary,
      originalBinaryProperty: 'source', revisedBinaryProperty: 'source' });
    action('Reject invalid template', 'createForm', { ...binary, formFields: '[]' });
    action('Reject invalid paper', 'createForm', { inputMethod: 'blank', outputType: 'binary',
      formFields: JSON.stringify({ blank: { pages: 0 }, fields: [] }) });
    action('Reject invalid mode', 'flatten', { ...binary, flattenMode: 'invalid' });
    action('Reject invalid output', 'addPageNumbers', { ...binary, outputType: 'invalid' });
  }
}
const workflow = { id, name: 'MorphoPDF synthetic verification', nodes, connections, active: false, settings: {} };
writeFileSync(resolve(dir, 'flow.json'), JSON.stringify(workflow));
const shell = `
set -eu
umask 077
nodes=/tmp/profile/.n8n/nodes/node_modules
mkdir -p "$nodes/n8n-nodes-morphopdf"
tar -xzf /candidate.tgz -C "$nodes/n8n-nodes-morphopdf" --strip-components=1
ln -s /usr/local/lib/node_modules/n8n/node_modules/n8n-workflow "$nodes/n8n-workflow"
cat > /tmp/credentials.json
n8n import:credentials --input=/tmp/credentials.json
n8n import:workflow --input=/files/flow.json
n8n execute --id=MorphoFixture001 --rawOutput
`;
const env = {
  N8N_DIAGNOSTICS_ENABLED: 'false', N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
  N8N_TEMPLATES_ENABLED: 'false', N8N_PERSONALIZATION_ENABLED: 'false',
  N8N_USER_FOLDER: '/tmp/profile', N8N_RESTRICT_FILE_ACCESS_TO: '/files',
  N8N_COMMUNITY_PACKAGES_ENABLED: 'true', N8N_COMMUNITY_PACKAGES_PREVENT_LOADING: 'false',
  N8N_DEFAULT_BINARY_DATA_MODE: 'filesystem', N8N_RUNNERS_ENABLED: 'false',
  N8N_LOG_LEVEL: 'info', N8N_BLOCK_ENV_ACCESS_IN_NODE: 'true',
};
const result = spawnSync('docker', [
  'run', '-i', '--rm', '--tmpfs', '/tmp:rw,nosuid,nodev,mode=1777,size=384m',
  ...(!live ? ['--network', 'none'] : []),
  ...Object.entries(env).flatMap(([k, v]) => ['-e', k + '=' + v]),
  '--mount', 'type=bind,source=' + packagePath + ',target=/candidate.tgz,readonly',
  '--mount', 'type=bind,source=' + dir + ',target=/files',
  '--entrypoint', 'sh', 'docker.n8n.io/n8nio/n8n:2.49.9', '-c', shell,
], { input: JSON.stringify(credentials), encoding: 'utf8', timeout: 480000,
  env: { ...process.env, MORPHOPDF_API_KEY: '' }, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
const output = (result.stdout + result.stderr).replaceAll(key, '[hidden]');
if (result.status !== 0) {
  if (!live) console.error(output.slice(-2200));
  if (live) {
    const safe = output.match(/(MorphoPDF returned HTTP [0-9]+|[A-Z_]{5,}_ERROR|[A-Z_]{4,}_FAILED|[A-Z_]{4,}_UNAVAILABLE|[A-Z_]{4,}_REQUIRED|[A-Z_]{4,}_EXCEEDED|[A-Z_]{4,}_INVALID|The PDF or its verification headers|The PDF differs|Use a reviewed version|Choose a nonempty PDF|does not have a binary field|Could not complete the request|ENOTFOUND|ECONNRESET|ETIMEDOUT|CERT_[A-Z_]+|EACCES)/g);
    if (safe) console.error([...new Set(safe)]);
  }
  const code = output.match(/(INVALID_PLAN|INVALID_RESPONSE|SOURCE_MISMATCH|ALREADY_SEARCHABLE|OCR_TEXT_NOT_FOUND|REQUEST_FAILED|Unrecognized node type|NodeApiError|NodeOperationError)/)?.[0];
  throw new Error('n8n execution failed (' + (code || result.status || result.error?.code) + ')');
}
if (!live) {
  assert.match(output, /INVALID_PAGE_RANGE/);
  assert.match(output, /SOURCE_MISMATCH/);
  assert.match(output, /INVALID_COMPARE_INPUT/);
  assert.match(output, /INVALID_FORM_FIELDS/);
  assert.match(output, /INVALID_BLANK_FORM/);
  assert.match(output, /INVALID_FLATTEN_OPTIONS/);
  assert.match(output, /INVALID_PAGE_NUMBER_OPTIONS/);
  console.log('PASS installed n8n node, OCR, Redact, Compare PDFs, PDF Form Creator, Flatten, Add Page Numbers and paired errors offline');
} else {
  const receipts = compare ? ['originalPages', 'revisedPages', 'changedPages', 'changeCount', 'outputSize']
    : forms ? ['fieldCount', 'widgetCount', 'pageCount', 'outputSize'] : pageTools ? ['pagesNumbered', 'adjustedPages', 'fieldsFlattened', 'annotationsFlattened']
    : ['processedPages', 'redactedMarks'];
  for (const field of receipts) assert(output.includes(field), 'Missing result field ' + field);
  assert(!output.includes('x-download-url') && !output.includes('"downloadUrl"'), 'Unexpected link in binary workflow');
  runPython('check');
  console.log('PASS real n8n workflow using synthetic files in ' + dir);
}
