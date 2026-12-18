import type {
  IExecuteFunctions,
  IHttpRequestMethods,
  INodeExecutionData,
} from 'n8n-workflow';
import type { InputFile } from './types';
import { requestMorphoPdf } from './request';
import type { MorphoPdfResponse } from './request';

export { prepareOutput } from './output';

/**
 * Generate a random boundary string for multipart form data
 */
function generateBoundary(): string {
  return '----n8nFormBoundary' + Math.random().toString(36).substring(2);
}

/**
 * Build a multipart form data body manually without external dependencies
 * This is required for n8n Cloud compatibility (form-data package is not allowed)
 */
function buildMultipartBody(
  formData: Record<string, unknown>,
  boundary: string,
): Buffer {
  const parts: Buffer[] = [];
  const CRLF = '\r\n';

  for (const [key, fieldData] of Object.entries(formData)) {
    if (typeof fieldData === 'object' && fieldData !== null && 'value' in fieldData) {
      // Handle file fields with { value, options } format
      const fileField = fieldData as { value: Buffer; options?: { filename?: string; contentType?: string } };
      // Convert numbered file fields (file0, file1, etc.) to 'files' for backend compatibility
      const effectiveKey = /^file\d+$/.test(key) ? 'files' : key;
      const filename = (fileField.options?.filename || 'file').replace(/["\r\n]/g, '_');
      const contentType = (fileField.options?.contentType || 'application/octet-stream').replace(/[\r\n]/g, '');

      const header = `--${boundary}${CRLF}` +
        `Content-Disposition: form-data; name="${effectiveKey}"; filename="${filename}"${CRLF}` +
        `Content-Type: ${contentType}${CRLF}${CRLF}`;

      parts.push(Buffer.from(header, 'utf-8'));
      parts.push(fileField.value);
      parts.push(Buffer.from(CRLF, 'utf-8'));
    } else if (Array.isArray(fieldData)) {
      // Handle arrays (e.g., multiple files passed as array)
      for (const item of fieldData) {
        if (typeof item === 'object' && item !== null && 'value' in item) {
          const fileField = item as { value: Buffer; options?: { filename?: string; contentType?: string } };
          const filename = (fileField.options?.filename || 'file').replace(/["\r\n]/g, '_');
          const contentType = (fileField.options?.contentType || 'application/octet-stream').replace(/[\r\n]/g, '');

          const header = `--${boundary}${CRLF}` +
            `Content-Disposition: form-data; name="${key}"; filename="${filename}"${CRLF}` +
            `Content-Type: ${contentType}${CRLF}${CRLF}`;

          parts.push(Buffer.from(header, 'utf-8'));
          parts.push(fileField.value);
          parts.push(Buffer.from(CRLF, 'utf-8'));
        } else {
          const header = `--${boundary}${CRLF}` +
            `Content-Disposition: form-data; name="${key}"${CRLF}${CRLF}`;
          parts.push(Buffer.from(header + String(item) + CRLF, 'utf-8'));
        }
      }
    } else {
      // Handle regular string/number fields
      const header = `--${boundary}${CRLF}` +
        `Content-Disposition: form-data; name="${key}"${CRLF}${CRLF}`;
      parts.push(Buffer.from(header + String(fieldData) + CRLF, 'utf-8'));
    }
  }

  // Add closing boundary
  parts.push(Buffer.from(`--${boundary}--${CRLF}`, 'utf-8'));

  return Buffer.concat(parts);
}

/**
 * Make an authenticated request to the MorphoPDF API
 * @param outputType - 'binary' returns raw file, 'url' returns JSON with downloadUrl
 */
export async function morphoPdfApiRequest(
  this: IExecuteFunctions,
  method: IHttpRequestMethods,
  endpoint: string,
  body?: object,
  formData?: Record<string, unknown>,
  qs?: Record<string, string | number>,
  outputType: 'binary' | 'url' | 'json' = 'binary',
): Promise<MorphoPdfResponse> {
  if (formData) {
    const boundary = generateBoundary();
    return requestMorphoPdf.call(this, method, endpoint, {
      body: buildMultipartBody(formData, boundary),
      contentType: 'multipart/form-data; boundary=' + boundary,
    }, qs, outputType);
  }
  return requestMorphoPdf.call(this, method, endpoint,
    body ? { body, contentType: 'application/json' } : undefined, qs, outputType);
}

/**
 * Extract input file from binary data or prepare URL request
 */
export async function getInputFile(
  this: IExecuteFunctions,
  itemIndex: number,
  forcedInputMethod?: string,
): Promise<InputFile> {
  // If forcedInputMethod is provided (e.g. for HTML/Markdown), use it
  // Otherwise try to get 'inputMethod' parameter, defaulting to 'url' if not found
  let inputMethod = forcedInputMethod;
  if (!inputMethod) {
    try {
      inputMethod = this.getNodeParameter('inputMethod', itemIndex) as string;
    } catch {
      inputMethod = 'url';
    }
  }

  if (inputMethod === 'binary') {
    const binaryPropertyName = this.getNodeParameter(
      'binaryPropertyName',
      itemIndex,
      'data',
    ) as string;
    const binaryData = this.helpers.assertBinaryData(itemIndex, binaryPropertyName);
    const buffer = await this.helpers.getBinaryDataBuffer(itemIndex, binaryPropertyName);

    return {
      content: buffer,
      fileName: binaryData.fileName || 'file.pdf',
      mimeType: binaryData.mimeType || 'application/pdf',
    };
  }

  // URL method - return empty content, API will fetch from URL
  const fileUrl = this.getNodeParameter('fileUrl', itemIndex) as string;
  return {
    content: Buffer.from(''),
    fileName: extractFilenameFromUrl(fileUrl),
    mimeType: 'application/pdf',
  };
}

/**
 * Get multiple input files for merge operations
 */
export async function getMultipleInputFiles(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<InputFile[]> {
  const files: InputFile[] = [];
  const binaryPropertyName = this.getNodeParameter('binaryPropertyName', 0, 'data') as string;

  for (let i = 0; i < items.length; i++) {
    try {
      const binaryData = this.helpers.assertBinaryData(i, binaryPropertyName);
      const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);

      files.push({
        content: buffer,
        fileName: binaryData.fileName || `file${i + 1}.pdf`,
        mimeType: binaryData.mimeType || 'application/pdf',
      });
    } catch {
      // Skip items without binary data
      continue;
    }
  }

  return files;
}

/**
 * Extract filename from URL
 */
export function extractFilenameFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const filename = pathname.split('/').pop();
    return filename || 'document.pdf';
  } catch {
    return 'document.pdf';
  }
}

/**
 * Get output filename based on operation
 */
export function getOutputFilename(operation: string, inputFilename?: string): string {
  const baseName = inputFilename?.replace(/\.[^/.]+$/, '') || 'document';

  const operationSuffixes: Record<string, string> = {
    merge: 'merged.pdf',
    split: 'split.zip',
    compress: `${baseName}_compressed.pdf`,
    rotate: `${baseName}_rotated.pdf`,
    crop: `${baseName}_cropped.pdf`,
    organize: `${baseName}_organized.pdf`,
    edit: `${baseName}_edited.pdf`,
    watermark: `${baseName}_watermarked.pdf`,
    sign: `${baseName}_signed.pdf`,
    protect: `${baseName}_protected.pdf`,
    unlock: `${baseName}_unlocked.pdf`,
    pdfToWord: `${baseName}.docx`,
    pdfToExcel: `${baseName}.xlsx`,
    pdfToPowerpoint: `${baseName}.pptx`,
    pdfToImage: `${baseName}.png`,
    wordToPdf: `${baseName}.pdf`,
    excelToPdf: `${baseName}.pdf`,
    powerpointToPdf: `${baseName}.pdf`,
    imageToPdf: 'images.pdf',
    htmlToPdf: 'webpage.pdf',
    markdownToPdf: `${baseName}.pdf`,
  };

  return operationSuffixes[operation] || `${baseName}_output.pdf`;
}

/**
 * Get MIME type for output based on operation
 */
export function getOutputMimeType(operation: string): string {
  const mimeTypes: Record<string, string> = {
    pdfToWord: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    pdfToExcel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pdfToPowerpoint: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    pdfToImage: 'image/png',
    split: 'application/zip',
  };

  return mimeTypes[operation] || 'application/pdf';
}
