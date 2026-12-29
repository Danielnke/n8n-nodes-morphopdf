import type { IDataObject } from 'n8n-workflow';
import { MorphoPdfError } from './errors';
import type { MorphoPdfResponse } from './request';

// Page tools provide the same counts in headers for inline files and JSON for links.
export function readPageResult(response: MorphoPdfResponse, output: 'binary' | 'url') {
  const { body, headers } = response;
  const binary = output === 'binary';
  const fail = (): never => {
    throw new MorphoPdfError('INVALID_RESPONSE', 'The PDF or its processing counts could not be verified.',
      undefined, headers['x-request-id']);
  };
  function count(field: string, header: string) {
    const value = binary ? headers[header] : (body as IDataObject)[field];
    const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) return fail();
    return n;
  }
  const pageCount = count('pageCount', 'x-page-count');
  const outputSize = count('outputSize', 'x-output-size');
  if (!pageCount || !outputSize) fail();
  if (binary && (!Buffer.isBuffer(body) || body.length !== outputSize || headers['x-download-url'] ||
    !body.subarray(0, 5).equals(Buffer.from('%PDF-')) || !body.subarray(-1024).includes('%%EOF'))) fail();
  return { count, fail, pageCount, outputSize };
}
