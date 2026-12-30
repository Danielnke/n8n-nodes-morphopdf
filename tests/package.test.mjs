import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('published files only include node, credential, package metadata and user documentation', () => {
  const npm = process.env.npm_execpath;
  const cmd = npm ? process.execPath : process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const args = [...(npm ? [npm] : []), 'pack', '--dry-run', '--ignore-scripts', '--json'];
  const report = JSON.parse(execFileSync(cmd, args, {
    encoding: 'utf8', windowsHide: true, shell: !npm && process.platform === 'win32',
  }));
  const manifest = JSON.parse(readFileSync('package.json'));
  // npm 11 returns an array. npm 12 keys its report by package name.
  const packed = Array.isArray(report) ? report[0] : report[manifest.name];
  assert.equal(packed.name, manifest.name);
  const files = packed.files.map(entry => entry.path);
  for (const name of files) {
    assert.match(name, /^(?:package\.json|README\.md|LICENSE\.md|dist\/(?:nodes|credentials)\/[\w/.-]+\.(?:js|ts|map|svg|json))$/);
  }
  assert.equal(packed.version, manifest.version);
  for (const name of [...manifest.n8n.nodes, ...manifest.n8n.credentials,
    'dist/nodes/MorphoPdf/MorphoPdf.node.json', 'dist/nodes/MorphoPdf/morphopdf.svg',
    'dist/nodes/MorphoPdf/shared/page-result.js',
    'dist/nodes/MorphoPdf/shared/fields/page-numbers.js',
    'dist/nodes/MorphoPdf/actions/documentManagement/create-form.operation.js',
    'dist/nodes/MorphoPdf/shared/form-schema.js',
    'dist/nodes/MorphoPdf/shared/compare-schema.js',
    'dist/nodes/MorphoPdf/actions/documentManagement/compare.operation.js',
    'dist/nodes/MorphoPdf/actions/documentManagement/flatten.operation.js',
    'dist/nodes/MorphoPdf/actions/documentManagement/page-numbers.operation.js',
    'dist/nodes/MorphoPdf/actions/documentManagement/ocr.operation.js',
    'dist/nodes/MorphoPdf/actions/securitySigning/redact.operation.js']) assert(files.includes(name), name);
});
