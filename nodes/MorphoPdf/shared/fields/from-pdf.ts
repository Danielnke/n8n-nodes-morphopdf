import type { INodeProperties } from 'n8n-workflow';

/**
 * Image Format (for pdfToImage)
 */
export const imageFormatProperty: INodeProperties = {
  displayName: 'Image Format',
  name: 'imageFormat',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToImage'],
    },
  },
  options: [
    { name: 'PNG', value: 'png' },
    { name: 'JPEG', value: 'jpg' },
  ],
  default: 'png',
};

/**
 * DPI (for pdfToImage)
 */
export const dpiProperty: INodeProperties = {
  displayName: 'DPI (Resolution)',
  name: 'dpi',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToImage'],
    },
  },
  options: [
    { name: '72 (Screen)', value: 72 },
    { name: '96 (Web)', value: 96 },
    { name: '150 (Standard)', value: 150 },
    { name: '300 (Print)', value: 300 },
    { name: '600 (High Quality)', value: 600 },
  ],
  default: 150,
};

/**
 * Page Range (for pdfToImage)
 * {{$fromAI('pageRange', 'Pages to convert: all, 1, 1-5, or 1,3,5', 'string')}}
 */
export const pageRangeProperty: INodeProperties = {
  displayName: 'Page Range',
  name: 'pageRange',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToImage'],
    },
  },
  default: 'all',
  placeholder: 'all, 1, 1-5, or 1,3,5',
  description: 'Pages to convert: "all", single page "1", range "1-5", or list "1,3,5"',
};

/**
 * OCR for scanned PDFs
 */
export const ocrForScannedProperty: INodeProperties = {
  displayName: 'OCR for Scanned PDFs',
  name: 'ocrForScanned',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToWord'],
    },
  },
  default: false,
  description: 'Whether to enable OCR to extract text from scanned/image-based PDFs',
};

/**
 * JPEG Quality
 */
export const jpegQualityProperty: INodeProperties = {
  displayName: 'JPEG Quality',
  name: 'jpegQuality',
  type: 'number',
  typeOptions: {
    minValue: 1,
    maxValue: 100,
  },
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToImage'],
      imageFormat: ['jpg'],
    },
  },
  default: 85,
  description: 'JPEG compression quality (1-100, higher = better quality, larger file)',
};

/**
 * Excel Conversion Mode
 */
export const excelModeProperty: INodeProperties = {
  displayName: 'Mode',
  name: 'excelMode',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToExcel'],
    },
  },
  options: [
    { name: 'Convert (Extract Tables)', value: 'convert', description: 'Extract tables and create Excel file' },
    { name: 'Detect (Find Table Regions)', value: 'detect', description: 'Return JSON with detected table locations' },
  ],
  default: 'convert',
  description: 'Convert mode extracts tables to Excel. Detect mode returns table region coordinates.',
};

/**
 * Excel Regions JSON
 */
export const excelRegionsProperty: INodeProperties = {
  displayName: 'Table Regions (JSON)',
  name: 'excelRegions',
  type: 'string',
  typeOptions: {
    rows: 4,
  },
  displayOptions: {
    show: {
      resource: ['pdfToFormat'],
      operation: ['pdfToExcel'],
      excelMode: ['convert'],
    },
  },
  default: '',
  placeholder: '[{"page": 1, "x": 50, "y": 100, "width": 500, "height": 200}]',
  description: 'Optional JSON array defining explicit table regions to extract. Leave empty for auto-detection.',
};
