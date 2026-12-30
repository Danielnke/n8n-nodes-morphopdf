import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import {
  documentManagementOperationProperty,
  formatToPdfOperationProperty,
  outputBinaryPropertyNameProperty,
  outputTypeProperty,
  qualityProperty,
  securitySigningOperationProperty,
} from './descriptions';

const utilities = ['generatePreviews', 'scanExcel'];

function withOperations(property: INodeProperties, additions: INodePropertyOptions[]): INodeProperties {
  const options = [...(property.options ?? []), ...additions];
  return { ...property, options: options.sort((first, second) => first.name.localeCompare(second.name)) };
}

export const securityOperations = withOperations(securitySigningOperationProperty, [
  { name: 'Redact PDF', value: 'redact', action: 'Redact a PDF', description: 'Remove reviewed areas from an image-only copy of a PDF' },
]);

export const documentOperations = withOperations(documentManagementOperationProperty, [
  { name: 'Compare PDFs', value: 'compare', action: 'Compare two PDFs', description: 'Highlight visual changes between an original PDF and a revision in a side-by-side report' },
  { name: 'PDF Form Creator', value: 'createForm', action: 'Create a fillable PDF form', description: 'Build a fillable form from scratch or add fields to an existing PDF' },
  { name: 'Flatten PDF', value: 'flatten', action: 'Flatten a PDF', description: 'Turn form fields, visible annotations or both into static page content' },
  { name: 'Add Page Numbers', value: 'addPageNumbers', action: 'Add page numbers to a PDF', description: 'Number all or selected pages of a PDF' },
  { name: 'OCR PDF', value: 'ocr', action: 'Make a scanned PDF searchable', description: 'Recognize printed English on scanned PDF pages' },
  { name: 'Edit PDF', value: 'edit', action: 'Edit a PDF', description: 'Apply edits to a PDF using a Pro or Business API key' },
  { name: 'Generate PDF Previews', value: 'generatePreviews', action: 'Generate PDF previews', description: 'Return PDF page thumbnails as JSON' },
]);

export const formatOperations = withOperations(formatToPdfOperationProperty, [
  { name: 'Scan Excel Workbook', value: 'scanExcel', action: 'Scan an Excel workbook', description: 'Return workbook sheet details as JSON' },
]);

export const compressionQuality: INodeProperties = { ...qualityProperty, default: 'high' };

export const resultType: INodeProperties = {
  ...outputTypeProperty,
  displayOptions: { hide: { operation: utilities, excelMode: ['detect'] } },
  options: [
    { name: 'Binary Data', value: 'binary', description: 'Return the processed file as binary data' },
    { name: 'URL', value: 'url', description: 'Return the temporary download URL issued by MorphoPDF' },
  ],
};

export const resultBinaryProperty: INodeProperties = {
  ...outputBinaryPropertyNameProperty,
  displayOptions: {
    ...outputBinaryPropertyNameProperty.displayOptions,
    hide: { operation: utilities, excelMode: ['detect'] },
  },
};

export const editCoordinateSpace: INodeProperties = {
  displayName: 'Coordinate Space',
  name: 'editCoordinateSpace',
  type: 'options',
  default: 'media',
  displayOptions: { show: { resource: ['documentManagement'], operation: ['edit'] } },
  options: [
    { name: 'Media', value: 'media', description: 'Use PDF units from the top left of the unrotated page' },
    { name: 'Visible', value: 'visible', description: 'Use fractions from 0 to 1 from the top left of the displayed page' },
  ],
};

export const editsProperty: INodeProperties = {
  displayName: 'Edits',
  name: 'edits',
  type: 'json',
  default: '[]',
  required: true,
  displayOptions: { show: { resource: ['documentManagement'], operation: ['edit'] } },
  description: 'JSON array of 1 to 180 edits with type, page (starting at 1), position, and data. Requires a Pro or Business API key.',
};

export const wordPageRange: INodeProperties = {
  displayName: 'Page Range',
  name: 'pageRange',
  type: 'string',
  default: 'all',
  displayOptions: { show: { resource: ['pdfToFormat'], operation: ['pdfToWord'] } },
  description: 'Pages to convert, such as 1,3-5. Use all to convert every page.',
};

export const excelOutputFormat: INodeProperties = {
  displayName: 'Spreadsheet Format',
  name: 'excelOutputFormat',
  type: 'options',
  default: 'xlsx',
  displayOptions: { show: { operation: ['pdfToExcel'], excelMode: ['convert'] } },
  options: [
    { name: 'CSV', value: 'csv' },
    { name: 'XLSX', value: 'xlsx' },
  ],
};
