import type { INodeProperties } from 'n8n-workflow';

/**
 * HTML Source Type
 */
export const htmlSourceTypeProperty: INodeProperties = {
  displayName: 'Source Type',
  name: 'htmlSourceType',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  options: [
    { name: 'URL', value: 'url', description: 'Render a webpage to PDF' },
    { name: 'HTML Content', value: 'html', description: 'Convert HTML string to PDF' },
    { name: 'HTML File', value: 'binary', description: 'Upload an HTML file to convert' },
  ],
  default: 'url',
};

/**
 * HTML URL
 */
export const htmlUrlProperty: INodeProperties = {
  displayName: 'URL',
  name: 'htmlUrl',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
      htmlSourceType: ['url'],
    },
  },
  default: '',
  placeholder: 'https://example.com',
  description: 'URL of the webpage to convert',
};

/**
 * HTML Content
 */
export const htmlContentProperty: INodeProperties = {
  displayName: 'HTML Content',
  name: 'htmlContent',
  type: 'string',
  typeOptions: {
    rows: 10,
  },
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
      htmlSourceType: ['html'],
    },
  },
  default: '',
  placeholder: '<html><body><h1>Hello World</h1></body></html>',
  description: 'HTML content to convert to PDF',
};

/**
 * Page Format
 */
export const pageFormatProperty: INodeProperties = {
  displayName: 'Page Format',
  name: 'pageFormat',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf', 'markdownToPdf'],
    },
  },
  options: [
    { name: 'A4', value: 'A4' },
    { name: 'Letter', value: 'Letter' },
    { name: 'Legal', value: 'Legal' },
  ],
  default: 'A4',
};

/**
 * Landscape orientation
 */
export const landscapeProperty: INodeProperties = {
  displayName: 'Landscape',
  name: 'landscape',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf', 'markdownToPdf'],
    },
  },
  default: false,
  description: 'Whether to use landscape orientation',
};

/**
 * Markdown Input Method - Binary, Text, or URL
 */
export const markdownInputMethodProperty: INodeProperties = {
  displayName: 'Input Method',
  name: 'markdownInputMethod',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['markdownToPdf'],
    },
  },
  options: [
    {
      name: 'Binary Data',
      value: 'binary',
      description: 'Use markdown file from a previous node',
    },
    {
      name: 'Raw Markdown',
      value: 'text',
      description: 'Enter markdown content directly',
    },
    {
      name: 'URL',
      value: 'url',
      description: 'Fetch markdown file from a public URL',
    },
  ],
  default: 'binary',
  description: 'How to provide the markdown content',
};

/**
 * Markdown Content - Raw text input
 */
export const markdownContentProperty: INodeProperties = {
  displayName: 'Markdown Content',
  name: 'markdownContent',
  type: 'string',
  typeOptions: {
    rows: 10,
  },
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['markdownToPdf'],
      markdownInputMethod: ['text'],
    },
  },
  default: '',
  placeholder: '# Hello World\n\nThis is **bold** and *italic* text.',
  description: 'Raw Markdown content to convert to PDF',
};

/**
 * Markdown Binary Property Name (for file upload)
 */
export const markdownBinaryPropertyNameProperty: INodeProperties = {
  displayName: 'Input Binary Property',
  name: 'binaryPropertyName',
  type: 'string',
  default: 'data',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['markdownToPdf'],
      markdownInputMethod: ['binary'],
    },
  },
  description: 'Name of the binary property containing the markdown file',
  hint: 'The property name from a previous node (e.g., "data" from HTTP Request)',
};

/**
 * Markdown URL (for URL input)
 */
export const markdownUrlProperty: INodeProperties = {
  displayName: 'Markdown File URL',
  name: 'markdownUrl',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['markdownToPdf'],
      markdownInputMethod: ['url'],
    },
  },
  default: '',
  placeholder: 'https://example.com/document.md',
  description: 'URL of the markdown file to fetch and convert',
};

/**
 * Print Background
 */
export const printBackgroundProperty: INodeProperties = {
  displayName: 'Print Background',
  name: 'printBackground',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: true,
  description: 'Whether to print background colors and images',
};

/**
 * Scale
 */
export const scaleProperty: INodeProperties = {
  displayName: 'Scale',
  name: 'scale',
  type: 'number',
  typeOptions: {
    minValue: 0.1,
    maxValue: 2,
    numberStepSize: 0.1,
  },
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: 1,
  description: 'Scale factor for rendering (0.1 to 2)',
};

/**
 * Margin Top
 */
export const marginTopProperty: INodeProperties = {
  displayName: 'Margin Top',
  name: 'marginTop',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: '0mm',
  placeholder: '10mm',
  description: 'Top margin (e.g., "10mm", "1in", "72pt")',
};

/**
 * Margin Right
 */
export const marginRightProperty: INodeProperties = {
  displayName: 'Margin Right',
  name: 'marginRight',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: '0mm',
  placeholder: '10mm',
  description: 'Right margin',
};

/**
 * Margin Bottom
 */
export const marginBottomProperty: INodeProperties = {
  displayName: 'Margin Bottom',
  name: 'marginBottom',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: '0mm',
  placeholder: '10mm',
  description: 'Bottom margin',
};

/**
 * Margin Left
 */
export const marginLeftProperty: INodeProperties = {
  displayName: 'Margin Left',
  name: 'marginLeft',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: '0mm',
  placeholder: '10mm',
  description: 'Left margin',
};

/**
 * Wait Until - Navigation strategy
 */
export const waitUntilProperty: INodeProperties = {
  displayName: 'Wait Until',
  name: 'waitUntil',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  options: [
    { name: 'Load', value: 'load', description: 'Wait for load event' },
    { name: 'DOM Content Loaded', value: 'domcontentloaded', description: 'Wait for DOMContentLoaded event' },
    { name: 'Network Idle (0)', value: 'networkidle0', description: 'Wait until no network connections for 500ms' },
    { name: 'Network Idle (2)', value: 'networkidle2', description: 'Wait until max 2 network connections for 500ms' },
  ],
  default: 'networkidle2',
  description: 'When to consider navigation complete',
};

/**
 * Timeout
 */
export const timeoutProperty: INodeProperties = {
  displayName: 'Timeout (Ms)',
  name: 'timeout',
  type: 'number',
  typeOptions: {
    minValue: 1000,
    maxValue: 55000,
  },
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: 55000,
  description: 'Maximum time to wait for page load (max 55000ms)',
};

/**
 * Wait For Selector
 */
export const waitForSelectorProperty: INodeProperties = {
  displayName: 'Wait For Selector',
  name: 'waitForSelector',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: '',
  placeholder: '#content, .main-container',
  description: 'CSS selector to wait for before generating PDF (optional)',
};

/**
 * Force Browser Rendering
 */
export const forceBrowserRenderingProperty: INodeProperties = {
  displayName: 'Force Browser Rendering',
  name: 'forceBrowserRendering',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['htmlToPdf'],
    },
  },
  default: false,
  description: 'Whether to force Puppeteer/Chromium instead of wkhtmltopdf for rendering',
};

/**
 * Image to PDF Page Size
 */
export const imageToPdfPageSizeProperty: INodeProperties = {
  displayName: 'Page Size',
  name: 'pageSize',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['imageToPdf'],
    },
  },
  options: [
    { name: 'A4', value: 'A4' },
    { name: 'Letter', value: 'Letter' },
    { name: 'Legal', value: 'Legal' },
    { name: 'Original (Fit to Image)', value: 'Original' },
  ],
  default: 'A4',
  description: 'Page size for the output PDF',
};

/**
 * Multiple Image URLs (for imageToPdf with URL input)
 */
export const imageFileUrlsProperty: INodeProperties = {
  displayName: 'Image URLs',
  name: 'imageFileUrls',
  type: 'string',
  default: '',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['imageToPdf'],
      inputMethod: ['url'],
    },
  },
  description: 'Public URLs of images to combine into PDF (comma-separated, no spaces). Order determines PDF page order.',
  placeholder: 'https://example.com/img1.jpg,https://example.com/img2.jpg',
};

/**
 * Background Color
 */
export const backgroundColorProperty: INodeProperties = {
  displayName: 'Background Color',
  name: 'backgroundColor',
  type: 'color',
  displayOptions: {
    show: {
      resource: ['formatToPdf'],
      operation: ['imageToPdf'],
      pageSize: ['A4', 'Letter', 'Legal'],
    },
  },
  default: '#FFFFFF',
  placeholder: '#FFFFFF',
  description: 'Background color in hex format (not applicable when page size is Original)',
};
