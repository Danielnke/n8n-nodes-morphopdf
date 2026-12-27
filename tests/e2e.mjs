// Run an npm tarball inside an ephemeral n8n installation. No workspace workflows are changed.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const live = process.argv.includes('--live');
const key = live ? process.env.MORPHOPDF_API_KEY : 'offline-fixture';
assert(key, 'Set MORPHOPDF_API_KEY for the live synthetic test');
const packagePath = resolve(process.argv[2]);
const python = process.env.PYTHON || 'python3';
mkdirSync('tmp', { recursive: true });
const dir = mkdtempSync(resolve('tmp', live ? 'live-' : 'offline-'));
const runPython = action => execFileSync(python, ['-B', 'tests/scan.py', action, dir],
  { stdio: 'inherit', windowsHide: true, env: { ...process.env, MORPHOPDF_API_KEY: '' } });
runPython('fixture');
const source = readFileSync(resolve(dir, 'scan.pdf'));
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
  operation: 'read', fileSelector: '/files/scan.pdf', options: { dataPropertyName: 'source' },
});
const save = name => add('Save ' + name, 'n8n-nodes-base.readWriteFile', 1, {
  operation: 'write', fileName: '/files/' + name + '.pdf', dataPropertyName: 'result', options: {},
});
function action(name, operation, fields = {}) {
  add(name, 'n8n-nodes-morphopdf.morphoPdf', 2, {
    resource: operation === 'ocr' ? 'documentManagement' : 'securitySigning',
    operation, binaryPropertyName: 'source', outputBinaryPropertyName: 'result', ...fields,
  }, { credentials: { morphoPdfApi: { id, name: 'Synthetic key' } },
    ...(!live && { onError: 'continueRegularOutput' }) });
}
add('Start', 'n8n-nodes-base.manualTrigger', 1);
read('Read original');
action('Recognize', 'ocr', { pageRange: live ? '1' : '4-1' });
if (live) save('ocr');
read('Read reviewed copy');
action('Remove reviewed area', 'redact', { redactionPlan: JSON.stringify(plan) });
if (live) {
  save('redacted');
  action('Check remaining text', 'ocr', { binaryPropertyName: 'result' });
  save('rechecked');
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
  console.log('PASS installed n8n node, binary fields, both operations and paired validation errors offline');
} else {
  assert(output.includes('processedPages') && output.includes('redactedMarks'), 'Missing operation receipt');
  runPython('check');
  console.log('PASS real n8n workflow using synthetic files in ' + dir);
}
