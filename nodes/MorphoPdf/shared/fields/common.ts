import type { INodeProperties } from 'n8n-workflow';

/**
 * Resource selector - 4 categories matching API documentation
 * {{$fromAI('resource', 'The PDF processing category: documentManagement, pdfToFormat, formatToPdf, or securitySigning', 'string')}}
 */
export const resourceProperty: INodeProperties = {
  displayName: 'Resource',
  name: 'resource',
  type: 'options',
  noDataExpression: true,
  options: [
    {
      name: 'Document Management',
      value: 'documentManagement',
      description: 'Merge, split, edit, organize, compress or recognize text in PDFs',
    },
    {
      name: 'PDF to Format',
      value: 'pdfToFormat',
      description: 'Convert PDF to Word, Excel, PowerPoint, or Image',
    },
    {
      name: 'Format to PDF',
      value: 'formatToPdf',
      description: 'Convert Word, Excel, PowerPoint, Image, HTML, or Markdown to PDF',
    },
    {
      name: 'Security & Signing',
      value: 'securitySigning',
      description: 'Protect, unlock, redact or sign PDF documents',
    },
  ],
  default: 'documentManagement',
};

/**
 * Document Management Operations
 * {{$fromAI('operation', 'The document operation: compress, merge, split, rotate, crop, organize, or watermark', 'string')}}
 */
export const documentManagementOperationProperty: INodeProperties = {
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: {
    show: {
      resource: ['documentManagement'],
    },
  },
  options: [
    { name: 'Compress PDF', value: 'compress', action: 'Compress PDF tool', description: 'Reduce PDF file size while maintaining quality' },
    { name: 'Crop PDF', value: 'crop', action: 'Crop PDF tool', description: 'Crop page margins or specific areas' },
    { name: 'Merge PDF', value: 'merge', action: 'Merge PDF tool', description: 'Combine 2 or more PDF files into a single document' },
    { name: 'Organize PDF', value: 'organize', action: 'Organize PDF tool', description: 'Reorder, delete, or duplicate pages' },
    { name: 'Rotate PDF', value: 'rotate', action: 'Rotate PDF tool', description: 'Rotate all or specific pages by 90, 180, or 270 degrees' },
    { name: 'Split PDF', value: 'split', action: 'Split PDF tool', description: 'Split PDF by page ranges or extract individual pages' },
    { name: 'Watermark PDF', value: 'watermark', action: 'Watermark PDF tool', description: 'Add text or image watermark to pages' },
  ],
  default: 'merge',
};

/**
 * PDF to Format Operations
 * {{$fromAI('operation', 'The conversion operation: pdfToWord, pdfToExcel, pdfToPowerpoint, or pdfToImage', 'string')}}
 */
export const pdfToFormatOperationProperty: INodeProperties = {
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
    },
  },
  options: [
    { name: 'PDF to Excel', value: 'pdfToExcel', action: 'Pdf to excel tool', description: 'Extract tables from PDF to XLSX' },
    { name: 'PDF to Image', value: 'pdfToImage', action: 'Pdf to image tool', description: 'Convert PDF pages to PNG or JPG' },
    { name: 'PDF to PowerPoint', value: 'pdfToPowerpoint', action: 'Pdf to power point tool', description: 'Convert PDF to PPTX format' },
    { name: 'PDF to Word', value: 'pdfToWord', action: 'Pdf to word tool', description: 'Convert PDF to DOCX format' },
  ],
  default: 'pdfToWord',
};

/**
 * Format to PDF Operations
 * {{$fromAI('operation', 'The conversion operation: wordToPdf, excelToPdf, powerpointToPdf, imageToPdf, htmlToPdf, or markdownToPdf', 'string')}}
 */
export const formatToPdfOperationProperty: INodeProperties = {
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
    },
  },
  options: [
    { name: 'Excel to PDF', value: 'excelToPdf', action: 'Excel to PDF tool', description: 'Convert XLSX to PDF' },
    { name: 'HTML to PDF', value: 'htmlToPdf', action: 'Html to pdf tool', description: 'Render webpage or HTML content to PDF' },
    { name: 'Image to PDF', value: 'imageToPdf', action: 'Image to PDF tool', description: 'Combine images into a PDF document' },
    { name: 'Markdown to PDF', value: 'markdownToPdf', action: 'Markdown to PDF tool', description: 'Convert Markdown text to PDF' },
    { name: 'PowerPoint to PDF', value: 'powerpointToPdf', action: 'Power point to pdf tool', description: 'Convert PPTX to PDF' },
    { name: 'Word to PDF', value: 'wordToPdf', action: 'Word to PDF tool', description: 'Convert DOCX to PDF' },
  ],
  default: 'wordToPdf',
};

/**
 * Security & Signing Operations
 * {{$fromAI('operation', 'The security operation: protect (add password), unlock (remove password), or sign (add signature)', 'string')}}
 */
export const securitySigningOperationProperty: INodeProperties = {
  displayName: 'Operation',
  name: 'operation',
  type: 'options',
  noDataExpression: true,
  displayOptions: {
    show: {
      resource: ['securitySigning'],
    },
  },
  options: [
    { name: 'Protect PDF', value: 'protect', action: 'Protect PDF tool', description: 'Add password and set permissions' },
    { name: 'Sign PDF', value: 'sign', action: 'Sign PDF tool', description: 'Add signature image to PDF' },
    { name: 'Unlock PDF', value: 'unlock', action: 'Unlock PDF tool', description: 'Remove password protection from PDF' },
  ],
  default: 'protect',
};

/**
 * Input Method - Binary or URL
 * {{$fromAI('inputMethod', 'How to provide input: binary (from previous node) or url (public URL). Use url for AI tools.', 'string')}}
 */
export const inputMethodProperty: INodeProperties = {
  displayName: 'Input Method',
  name: 'inputMethod',
  type: 'options',
  displayOptions: {
    hide: {
      operation: ['htmlToPdf', 'markdownToPdf', 'createForm'],
    },
  },
  options: [
    {
      name: 'Binary Data',
      value: 'binary',
      description: 'Use binary data from a previous node',
    },
    {
      name: 'URL',
      value: 'url',
      description: 'Fetch file from a public URL',
    },
  ],
  default: 'url',
  description: 'How to provide the input file (URL recommended for AI tool usage)',
};

/**
 * Binary Property Name (for binary input)
 */
export const binaryPropertyNameProperty: INodeProperties = {
  displayName: 'Input Binary Property',
  name: 'binaryPropertyName',
  type: 'string',
  default: 'data',
  displayOptions: {
    show: {
      inputMethod: ['binary'],
    },
    hide: {
      operation: ['merge', 'imageToPdf', 'compare'],
    },
  },
  description: 'Name of the binary property containing the input file',
  hint: 'The property name from a previous node (e.g., "data" from HTTP Request)',
};

/**
 * Binary Property Names (for merge/imageToPdf with multiple binary files)
 */
export const binaryPropertyNamesProperty: INodeProperties = {
  displayName: 'Input Binary Properties',
  name: 'binaryPropertyNames',
  type: 'string',
  default: '',
  displayOptions: {
    show: {
      inputMethod: ['binary'],
      operation: ['merge', 'imageToPdf'],
    },
  },
  description: 'Comma-separated binary property names (no spaces). Order determines merge/order.',
  hint: 'e.g., "file1,file2,file3" - from previous nodes output',
};

/**
 * HTML Binary Property Name (for HTML to PDF file upload)
 */
export const htmlBinaryPropertyNameProperty: INodeProperties = {
  displayName: 'Input Binary Property',
  name: 'binaryPropertyName',
  type: 'string',
  default: 'data',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
      htmlSourceType: ['binary'],
    },
  },
  description: 'Name of the binary property containing the HTML file',
  hint: 'The property name from a previous node (e.g., "data" from HTTP Request)',
};

/**
 * File URL (for URL input)
 * Note: Excluded from imageToPdf and merge which use their own multi-URL properties
 * {{$fromAI('fileUrl', 'Public URL of the input file (PDF, DOCX, XLSX, PPTX, HTML, or image depending on operation)', 'string')}}
 */
export const fileUrlProperty: INodeProperties = {
  displayName: 'File URL',
  name: 'fileUrl',
  type: 'string',
  default: '',
  displayOptions: {
    show: {
      inputMethod: ['url'],
    },
    hide: {
      operation: ['imageToPdf', 'merge', 'compare'],
    },
  },
  description: 'Public URL of the file to process',
  placeholder: 'https://example.com/document.pdf',
};

/**
 * Multiple File URLs (for merge with URL input)
 */
export const fileUrlsProperty: INodeProperties = {
  displayName: 'File URLs',
  name: 'fileUrls',
  type: 'string',
  default: '',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['merge'],
      inputMethod: ['url'],
    },
  },
  description: 'Public URLs of PDF files to merge (comma-separated, no spaces). Order determines merge order.',
  placeholder: 'https://example.com/doc1.pdf,https://example.com/doc2.pdf',
};

/**
 * Output Type - Binary or URL
 * {{$fromAI('outputType', 'How to return the result: binary (file data) or url (download link). Use url for AI tools.', 'string')}}
 */
export const outputTypeProperty: INodeProperties = {
  displayName: 'Output Type',
  name: 'outputType',
  type: 'options',
  options: [
    {
      name: 'Binary Data',
      value: 'binary',
      description: 'Return the file as binary data in the output',
    },
    {
      name: 'URL',
      value: 'url',
      description: 'Return a temporary download URL with its service-provided expiry',
    },
  ],
  default: 'url',
  description: 'How to return the processed file (URL recommended for AI tool usage)',
};

/**
 * Output Binary Property Name
 */
export const outputBinaryPropertyNameProperty: INodeProperties = {
  displayName: 'Output Binary Property',
  name: 'outputBinaryPropertyName',
  type: 'string',
  default: 'data',
  displayOptions: {
    show: {
      outputType: ['binary'],
    },
  },
  description: 'Name of the binary property to store the output file',
};
