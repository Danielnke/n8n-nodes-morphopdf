import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import {
  morphoPdfApiRequest,
  prepareOutput,
} from '../../shared/helpers';

/**
 * Normalize URL array from n8n's multipleValues parameter
 * Handles various formats: string, array of strings, nested arrays
 */
function normalizeUrls(urlsParam: unknown): string[] {
  if (!urlsParam) return [];

  // If it's a string, split by comma or newline
  if (typeof urlsParam === 'string') {
    return urlsParam
      .split(/[,\n]/)
      .map((url) => url.trim())
      .filter((url) => url.length > 0);
  }

  // If it's an array, flatten and filter
  if (Array.isArray(urlsParam)) {
    return urlsParam
      .flat()
      .map((url) => (typeof url === 'string' ? url.trim() : String(url).trim()))
      .filter((url) => url.length > 0);
  }

  return [];
}

export async function executeMerge(
  this: IExecuteFunctions,
  items: INodeExecutionData[],
): Promise<INodeExecutionData> {
  const inputMethod = this.getNodeParameter('inputMethod', 0, 'url') as string;
  const outputType = this.getNodeParameter('outputType', 0, 'url') as 'binary' | 'url';

  const version = this.getNode().typeVersion;
  const contributingItems = new Set<number>();
  let response: Awaited<ReturnType<typeof morphoPdfApiRequest>>;

  if (inputMethod === 'url') {
    // URL-based merge
    const urlsParam = this.getNodeParameter('fileUrls', 0);
    const urls = normalizeUrls(urlsParam);

    if (urls.length < 2) {
      throw new Error(`At least 2 URLs are required for merging. Received ${urls.length} URL(s).`);
    }

    const body = { urls };
    response = await morphoPdfApiRequest.call(
      this,
      'POST',
      '/pdf/merge',
      body,
      undefined,
      undefined,
      outputType,
    );
  } else {
    // Binary-based merge - collect files from comma-separated binary property names
    const binaryPropertyNamesParam = this.getNodeParameter('binaryPropertyNames', 0, 'data') as string;
    
    // Parse comma-separated property names
    const selectedNames = binaryPropertyNamesParam
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    
    if (version < 2 && selectedNames.length < 2) {
      throw new Error('At least 2 binary property names are required for merging. Provide comma-separated property names.');
    }
    
    const propertyNames = selectedNames.length ? selectedNames : ['data'];
    // Read in property order, then in input-item order.
    const files: Array<{ content: Buffer; fileName: string; mimeType: string }> = [];
    
    for (const propertyName of propertyNames) {
      for (let i = 0; i < items.length; i++) {
        try {
          const binaryData = this.helpers.assertBinaryData(i, propertyName);
          const buffer = await this.helpers.getBinaryDataBuffer(i, propertyName);
          contributingItems.add(i);
          files.push({
            content: buffer,
            fileName: binaryData.fileName || `file${files.length + 1}.pdf`,
            mimeType: binaryData.mimeType || 'application/pdf',
          });
        } catch {
          // Skip items without this binary property
          continue;
        }
      }
    }

    if (files.length < 2) {
      throw new Error('At least 2 PDF files are required for merging');
    }

    // Build multipart form data
    const formData: Record<string, unknown> = {};
    files.forEach((file, index) => {
      formData[`file${index}`] = {
        value: file.content,
        options: {
          filename: file.fileName,
          contentType: file.mimeType,
        },
      };
    });

    response = await morphoPdfApiRequest.call(
      this,
      'POST',
      '/pdf/merge',
      undefined,
      formData,
      undefined,
      outputType,
    );
  }

  const result = await prepareOutput.call(this, 0, response, 'merged.pdf', 'application/pdf', outputType);
  if (version >= 2 && contributingItems.size) {
    const pairs = Array.from(contributingItems, (item) => ({ item }));
    result.pairedItem = pairs.length === 1 ? pairs[0] : pairs;
  }
  return result;
}
