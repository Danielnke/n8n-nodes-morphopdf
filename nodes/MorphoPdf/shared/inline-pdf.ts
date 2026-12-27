import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { MorphoPdfError } from './errors';
import { getInputFile, morphoPdfApiRequest, prepareOutput } from './helpers';

type Operation = 'ocr' | 'redact';
type Headers = Record<string, string>;

export function invalidResponse(headers: Headers): never {
  throw new MorphoPdfError(
    'INVALID_RESPONSE',
    'The PDF or its verification headers are incomplete or inconsistent. No file was returned.',
    undefined,
    headers['x-request-id'],
  );
}

export function count(headers: Headers, key: string, max: number, min = 0): number {
  const text = headers[key];
  const value = Number(text);
  if (!/^\d+$/.test(text ?? '') || !Number.isSafeInteger(value) || value < min || value > max) {
    invalidResponse(headers);
  }
  return value;
}

type Upload = {
  fields: Record<string, string>;
  verify: (pdf: Buffer, headers: Headers, pages: number) => Record<string, number | string>;
};

export async function inlinePdf(
  this: IExecuteFunctions,
  itemIndex: number,
  operation: Operation,
  prepare: (source: Buffer) => Upload,
): Promise<INodeExecutionData> {
  const redact = operation === 'redact';
  const maxMiB = redact ? 25 : 50;
  const outputField = this.getNodeParameter('outputBinaryPropertyName', itemIndex, 'data') as string;
  if (!outputField?.trim()) throw new MorphoPdfError('INVALID_INPUT', 'Enter an output binary property.');
  const { content } = await getInputFile.call(this, itemIndex, 'binary');
  if (content.length > maxMiB * 1024 * 1024) {
    throw new MorphoPdfError('FILE_TOO_LARGE', 'Upload a PDF of at most ' + maxMiB + ' MiB.');
  }
  if (content.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new MorphoPdfError('INVALID_PDF', 'Choose a nonempty PDF in the input binary property.');
  }

  const { fields, verify } = prepare(content);
  const { body, headers } = await morphoPdfApiRequest.call(this, 'POST', '/pdf/' + operation,
    undefined, {
      file: { value: content, options: { filename: 'input.pdf', contentType: 'application/pdf' } },
      ...fields,
    }, { delivery: 'inline' }, 'binary');

  const maxBytes = (redact ? 64 : 100) * 1024 * 1024;
  if (!Buffer.isBuffer(body) || body.length > maxBytes ||
      headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/pdf' ||
      body.subarray(0, 5).toString('latin1') !== '%PDF-' ||
      !/%%EOF\s*$/.test(body.subarray(-1024).toString('latin1')) ||
      (headers['content-length'] !== undefined && count(headers, 'content-length', maxBytes) !== body.length) ||
      headers['x-download-url'] || headers.location) {
    invalidResponse(headers);
  }
  const pageCount = count(headers, 'x-page-count', redact ? 50 : 150, 1);
  const details = verify(body, headers, pageCount);
  // Keep document names, request fields and unrelated infrastructure headers out of workflow data.
  const metadata = Object.fromEntries(Object.entries(headers)
    .filter(([key]) => /^x-(page-count|request-id|output-size|redacted-(marks|sha256)|ocr-(selected|processed|skipped|unreadable)-pages)$/.test(key)));
  const result = await prepareOutput.call(this, itemIndex, { body, headers: metadata },
    redact ? 'redacted.pdf' : 'searchable.pdf', 'application/pdf');
  return { ...result, json: { ...result.json, pageCount, ...details } };
}
