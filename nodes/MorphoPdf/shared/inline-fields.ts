import type { INodeProperties } from 'n8n-workflow';
import { binaryPropertyNameProperty, outputBinaryPropertyNameProperty } from './descriptions';

const operations = ['ocr', 'redact'];

// Old saved nodes can still contain inputMethod or outputType after switching actions.
export function hideForInline(field: INodeProperties): INodeProperties {
  const hide = field.displayOptions?.hide;
  return {
    ...field,
    displayOptions: {
      ...field.displayOptions,
      hide: { ...hide, operation: [...(hide?.operation ?? []), ...operations] },
    },
  };
}

export const inlineInput: INodeProperties = {
  ...binaryPropertyNameProperty,
  required: true,
  displayOptions: { show: { operation: operations } },
  hint: 'Use the binary PDF from a previous node. This operation uploads the file to MorphoPDF.',
};

export const inlineOutput: INodeProperties = {
  ...outputBinaryPropertyNameProperty,
  required: true,
  displayOptions: { show: { operation: operations } },
  hint: 'The PDF is returned directly. No download link is created.',
};

export const ocrRange: INodeProperties = {
  displayName: 'Page Range',
  name: 'pageRange',
  type: 'string',
  default: '',
  placeholder: 'e.g. 1,3-5',
  displayOptions: { show: { resource: ['documentManagement'], operation: ['ocr'] } },
  description: 'Pages to check for printed English, starting at 1. Leave empty for all pages. The result keeps every page.',
};

export const redactionPlan: INodeProperties = {
  displayName: 'Redaction Plan',
  name: 'redactionPlan',
  type: 'json',
  default: '{}',
  required: true,
  displayOptions: { show: { resource: ['securitySigning'], operation: ['redact'] } },
  description: 'Reviewed version 1 JSON containing sourceSha256, pages and marks. Use the exact file reviewed. Coordinates are fractions from the visible top left.',
  hint: 'All pages become images. Unmarked copies stay visible. <a href="https://docs.morphopdf.com/api-reference/security/redact-pdf" target="_blank">Plan format</a>',
};
