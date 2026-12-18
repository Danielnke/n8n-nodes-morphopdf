import type { IDataObject } from 'n8n-workflow';

export class MorphoPdfError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly httpStatus?: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'MorphoPdfError';
  }
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null) return value as Record<string, unknown>;
  return undefined;
}

function string(value: unknown): string | undefined {
  return typeof value === 'string' && value.length ? value : undefined;
}

function status(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599
    ? value : undefined;
}

function parse(value: unknown): unknown {
  const payload: unknown = Buffer.isBuffer(value) ? value.toString('utf8') : value;
  if (typeof payload !== 'string') return payload;
  try {
    return JSON.parse(payload);
  } catch {
    return undefined;
  }
}

export function responseError(payload: unknown, httpStatus?: number, requestId?: string): MorphoPdfError {
  const body = record(payload);
  const error = record(body?.error);
  const code = string(error?.code) ?? string(body?.code) ?? 'HTTP_ERROR';
  const id = string(record(body?.meta)?.request_id) ?? requestId;
  const hint = string(error?.hint);
  const message = string(error?.message) ?? string(body?.error) ?? string(body?.message)
    ?? (httpStatus ? 'MorphoPDF returned HTTP ' + httpStatus + '.' : 'The MorphoPDF request failed.');
  const planMessage = code === 'PRO_REQUIRED' && !/pro or business/i.test(message)
    ? ' A Pro or Business API key is required.' : '';
  return new MorphoPdfError(code, message + planMessage + (hint ? ' Hint: ' + hint : ''), httpStatus, id);
}

export function requestError(value: unknown): MorphoPdfError {
  if (value instanceof MorphoPdfError) return value;
  const error = record(value);
  const response = record(error?.response);
  const httpStatus = status(response?.statusCode) ?? status(response?.status)
    ?? status(error?.httpCode) ?? status(error?.statusCode);
  if (response || httpStatus) {
    return responseError(parse(response?.body ?? response?.data ?? error?.error), httpStatus);
  }
  return new MorphoPdfError('REQUEST_FAILED', 'Could not complete the request to the MorphoPDF API.');
}

export function errorData(error: unknown): IDataObject {
  const message = error instanceof Error ? error.message : 'MorphoPDF processing failed.';
  if (error instanceof MorphoPdfError) {
    return {
      error: message,
      errorCode: error.code,
      ...(error.httpStatus === undefined ? {} : { httpStatus: error.httpStatus }),
      ...(error.requestId ? { requestId: error.requestId } : {}),
    };
  }
  return { error: message };
}
