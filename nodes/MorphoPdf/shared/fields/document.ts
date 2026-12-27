import type { INodeProperties } from 'n8n-workflow';

/**
 * Compression Quality
 */
export const qualityProperty: INodeProperties = {
  displayName: 'Quality',
  name: 'quality',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['compress'],
    },
  },
  options: [
    {
      name: 'Low (Smallest File)',
      value: 'low',
      description: 'Maximum compression - smallest file size',
    },
    {
      name: 'Medium (Balanced)',
      value: 'medium',
      description: 'Balanced compression and quality',
    },
    {
      name: 'High (Best Quality)',
      value: 'high',
      description: 'Minimal compression - best visual quality',
    },
  ],
  default: 'medium',
  description: 'Compression level. "Low" = maximum compression = smallest file.',
};

/**
 * Split Mode
 */
export const splitModeProperty: INodeProperties = {
  displayName: 'Split Mode',
  name: 'splitMode',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['split'],
    },
  },
  options: [
    {
      name: 'By Page Ranges',
      value: 'ranges',
      description: 'Split by page ranges (e.g., "1-3,4-6")',
    },
    {
      name: 'Individual Pages',
      value: 'individual',
      description: 'Extract each page as a separate PDF',
    },
  ],
  default: 'ranges',
};

/**
 * Page Ranges (for split)
 */
export const rangesProperty: INodeProperties = {
  displayName: 'Page Ranges',
  name: 'ranges',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['split'],
      splitMode: ['ranges'],
    },
  },
  default: '1-3,4-6',
  placeholder: '1-3,4-6,7-10',
  description: 'Comma-separated page ranges to extract',
};

/**
 * Rotation Angle
 */
export const rotationAngleProperty: INodeProperties = {
  displayName: 'Rotation Angle',
  name: 'angle',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['rotate'],
    },
  },
  options: [
    { name: '90° Clockwise', value: 90 },
    { name: '180°', value: 180 },
    { name: '90° Counter-Clockwise', value: 270 },
  ],
  default: 90,
};

/**
 * Pages to Rotate
 */
export const rotatePagesProperty: INodeProperties = {
  displayName: 'Pages',
  name: 'pages',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['rotate'],
    },
  },
  default: 'all',
  placeholder: 'all, 1,3,5, or 1-5',
  description: 'Which pages to rotate: "all", specific pages "1,3,5", or range "1-5"',
};

/**
 * New Page Order (for organize)
 */
export const newPageOrderProperty: INodeProperties = {
  displayName: 'New Page Order',
  name: 'newPageOrder',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['organize'],
    },
  },
  default: '',
  placeholder: '3,1,2,4',
  description: 'New order of pages (comma-separated page numbers). E.g., "3,1,2,4" moves page 3 first.',
};

/**
 * Crop Mode
 */
export const cropModeProperty: INodeProperties = {
  displayName: 'Crop Mode',
  name: 'cropMode',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  options: [
    { name: 'Uniform (All Pages)', value: 'uniform' },
    { name: 'Per Page', value: 'perPage' },
  ],
  default: 'uniform',
  description: 'Whether to apply the same crop to all pages or different crops per page',
};

/**
 * Crop Top Margin
 */
export const cropTopProperty: INodeProperties = {
  displayName: 'Top Margin (Points)',
  name: 'cropTop',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  default: 0,
  description: 'Amount to crop from the top edge (in points, 72 points = 1 inch)',
};

/**
 * Crop Right Margin
 */
export const cropRightProperty: INodeProperties = {
  displayName: 'Right Margin (Points)',
  name: 'cropRight',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  default: 0,
  description: 'Amount to crop from the right edge (in points)',
};

/**
 * Crop Bottom Margin
 */
export const cropBottomProperty: INodeProperties = {
  displayName: 'Bottom Margin (Points)',
  name: 'cropBottom',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  default: 0,
  description: 'Amount to crop from the bottom edge (in points)',
};

/**
 * Crop Left Margin
 */
export const cropLeftProperty: INodeProperties = {
  displayName: 'Left Margin (Points)',
  name: 'cropLeft',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  default: 0,
  description: 'Amount to crop from the left edge (in points)',
};

/**
 * Crop Data JSON - Region-based crop areas
 * API expects: [{ pageNumber: 1, cropArea: { x, y, width, height, unit } }]
 */
export const cropDataProperty: INodeProperties = {
  displayName: 'Crop Data (JSON)',
  name: 'cropData',
  type: 'string',
  typeOptions: {
    rows: 6,
  },
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['crop'],
    },
  },
  default: '[{"pageNumber": 1, "cropArea": {"x": 50, "y": 50, "width": 500, "height": 700, "unit": "pt"}}]',
  description: 'JSON array defining crop regions. Each item: { pageNumber, cropArea: { x, y, width, height, unit } }. Units: pt (points), px, mm, in.',
  hint: 'For "all" mode, only the first entry is used. For "single" mode, only listed pages are included in output.',
};

/**
 * Page Numbers (for individual split mode)
 */
export const pageNumbersProperty: INodeProperties = {
  displayName: 'Page Numbers (JSON)',
  name: 'pageNumbers',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['split'],
      splitMode: ['individual'],
    },
  },
  default: '[1, 2, 3]',
  placeholder: '[1, 3, 5, 7]',
  description: 'JSON array of specific page numbers to extract',
};

/**
 * Rotations JSON - Per-page rotation angles
 */
export const rotationsProperty: INodeProperties = {
  displayName: 'Per-Page Rotations (JSON)',
  name: 'rotations',
  type: 'string',
  typeOptions: {
    rows: 3,
  },
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['rotate'],
    },
  },
  default: '',
  placeholder: '{"1": 90, "3": 180, "5": 270}',
  description: 'JSON object mapping page numbers to rotation angles. Overrides global angle when provided.',
  hint: 'Leave empty to use global rotation angle for specified pages.',
};

/**
 * Rotated Pages
 */
export const rotatedPagesProperty: INodeProperties = {
  displayName: 'Rotated Pages (JSON)',
  name: 'rotatedPages',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['organize'],
    },
  },
  default: '',
  placeholder: '[2, 4]',
  description: 'JSON array of page numbers to rotate 90 degrees clockwise during reorganization',
};
