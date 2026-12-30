import type { IExecuteFunctions, IHttpRequestMethods, IHttpRequestOptions } from 'n8n-workflow';
import { MorphoPdfError, responseError, requestError } from './errors';

const API_BASE_URL = 'https://api.morphopdf.com/v1';

export interface MorphoPdfResponse {
  body: unknown;
  headers: Record<string, string>;
}

function responseHeaders(value: unknown): Record<string, string> {
  if (typeof value !== 'object' || value === null) return {};
  const entries = Object.entries(value).filter(([, field]) => typeof field === 'string' || typeof field === 'number');
  return Object.fromEntries(entries.map(([name, field]) => [name.toLowerCase(), String(field)]));
}

function bytes(value: unknown): Buffer | undefined {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  if (ArrayBuffer.isView(value)) return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  return undefined;
}

function jsonBody(value: unknown): unknown {
  const binary = bytes(value);
  const json: unknown = binary ? binary.toString('utf8') : value;
  if (typeof json !== 'string') return json;
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

export async function requestMorphoPdf(
  this: IExecuteFunctions,
  method: IHttpRequestMethods,
  endpoint: string,
  payload?: { body: object | Buffer; contentType: string },
  qs?: Record<string, string | number>,
  mode: 'binary' | 'url' | 'json' = 'binary',
): Promise<MorphoPdfResponse> {
  const options: IHttpRequestOptions = {
    method,
    url: API_BASE_URL + endpoint,
    qs: mode === 'binary' ? { ...qs, format: 'binary' } : qs,
    disableFollowRedirect: true,
    // These jobs can run for up to two minutes before the transfer starts.
    ...(['/pdf/ocr', '/pdf/redact', '/pdf/flatten', '/pdf/page-numbers', '/pdf/create-form', '/pdf/compare'].includes(endpoint)
      && { timeout: 150_000 }),
    returnFullResponse: true,
    ignoreHttpStatusErrors: true,
    encoding: 'arraybuffer',
  };
  if (payload) {
    options.body = Buffer.isBuffer(payload.body) ? payload.body : JSON.stringify(payload.body);
    options.headers = { 'Content-Type': payload.contentType };
    if (Buffer.isBuffer(payload.body)) {
      options.headers['Content-Length'] = String(payload.body.length);
    }
  }

  let response: { body: unknown; headers: unknown; statusCode: number };
  try {
    response = await this.helpers.httpRequestWithAuthentication.call(this, 'morphoPdfApi', options);
  } catch (error) {
    throw requestError(error);
  }

  const headers = responseHeaders(response.headers);
  const contentType = headers['content-type']?.split(';', 1)[0].toLowerCase();
  const requestId = headers['x-request-id'];
  if (response.statusCode < 200 || response.statusCode >= 300) {
    throw responseError(jsonBody(response.body), response.statusCode, requestId);
  }
  if (mode !== 'binary' || contentType === 'application/json' || contentType?.endsWith('+json')) {
    const body = jsonBody(response.body);
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new MorphoPdfError('INVALID_RESPONSE', 'MorphoPDF returned an invalid JSON response.', response.statusCode, requestId);
    }
    if ('error' in body || ('success' in body && body.success === false)) {
      throw responseError(body, response.statusCode, requestId);
    }
    if (mode === 'binary') {
      throw new MorphoPdfError('INVALID_RESPONSE', 'MorphoPDF returned JSON instead of a file.', response.statusCode, requestId);
    }
    return { body, headers };
  }
  const body = bytes(response.body);
  if (!body?.length || contentType === 'text/html' || (contentType === 'text/plain' && !headers['content-disposition'])) {
    throw new MorphoPdfError('INVALID_RESPONSE', 'MorphoPDF did not return a file.', response.statusCode, requestId);
  }
  return { body, headers };
}
