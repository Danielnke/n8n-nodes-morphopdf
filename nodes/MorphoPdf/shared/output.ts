import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { MorphoPdfError } from './errors';
import type { MorphoPdfResponse } from './request';

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function decoded(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function binaryFileName(headers: Record<string, string>): string | undefined {
  const disposition = headers['content-disposition'] ?? '';
  const extended = disposition.match(/(?:^|;)\s*filename\*=UTF-8'[^']*'([^;]+)/i)?.[1]?.trim();
  const plain = disposition.match(/(?:^|;)\s*filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  const header = text(headers['x-file-name']);
  const name = decoded(extended) ?? text(plain?.[1] ?? plain?.[2]?.trim()) ?? decoded(header) ?? header;
  return name?.replace(/[/\\\r\n]/g, '_');
}

function mimeForFile(name: string, fallback: string): string {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? fallback;
}

export function prepareJsonOutput(itemIndex: number, response: MorphoPdfResponse): INodeExecutionData {
  return { json: response.body as IDataObject, pairedItem: { item: itemIndex } };
}

export async function prepareOutput(
  this: IExecuteFunctions,
  itemIndex: number,
  response: MorphoPdfResponse,
  fallbackName: string,
  fallbackMimeType: string,
  outputType: 'binary' | 'url' = 'binary',
): Promise<INodeExecutionData> {
  const { body, headers } = response;
  if (outputType === 'url') {
    const result = body as IDataObject;
    const downloadUrl = text(result.downloadUrl);
    if (!downloadUrl) {
      throw new MorphoPdfError('MISSING_DOWNLOAD_URL', 'MorphoPDF did not return a download URL.', undefined, headers['x-request-id']);
    }
    const fileName = text(result.fileName) ?? fallbackName;
    const fileSize = result.outputSize ?? result.fileSize;
    const expiresIn = result.urlExpiresIn ?? result.expiresIn;
    return {
      json: {
        ...result,
        success: true,
        outputType: 'url',
        fileName,
        mimeType: text(result.mimeType) ?? text(result.contentType) ?? mimeForFile(fileName, fallbackMimeType),
        downloadUrl,
        ...(fileSize === undefined ? {} : { fileSize }),
        ...(expiresIn === undefined ? {} : { expiresIn }),
      },
      pairedItem: { item: itemIndex },
    };
  }

  if (!Buffer.isBuffer(body)) throw new MorphoPdfError('INVALID_RESPONSE', 'MorphoPDF did not return file bytes.');
  const fileName = binaryFileName(headers) ?? fallbackName;
  const contentType = text(headers['content-type']?.split(';', 1)[0].trim());
  const mimeType = contentType && contentType !== 'application/octet-stream'
    ? contentType : mimeForFile(fileName, fallbackMimeType);
  const binaryProperty = this.getNodeParameter('outputBinaryPropertyName', itemIndex, 'data') as string;
  const metadata = Object.fromEntries(Object.entries(headers)
    .filter(([name]) => /^x-(?!api-|middleware-|master-key)/.test(name)));
  const downloadUrl = headers['x-download-url'];
  const urlExpiresAt = headers['x-url-expires-at'];
  const expiresIn = headers['x-url-expires-in'];

  return {
    json: {
      success: true,
      fileName,
      fileSize: body.length,
      mimeType,
      ...(Object.keys(metadata).length ? { metadata } : {}),
      ...(downloadUrl ? { downloadUrl } : {}),
      ...(urlExpiresAt ? { urlExpiresAt } : {}),
      ...(expiresIn ? { expiresIn } : {}),
    },
    binary: { [binaryProperty]: await this.helpers.prepareBinaryData(body, fileName, mimeType) },
    pairedItem: { item: itemIndex },
  };
}
