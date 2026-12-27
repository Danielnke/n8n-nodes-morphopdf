import type { INodeProperties } from 'n8n-workflow';

/**
 * Watermark Type
 */
export const watermarkTypeProperty: INodeProperties = {
  displayName: 'Watermark Type',
  name: 'watermarkType',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
    },
  },
  options: [
    { name: 'Text', value: 'text' },
    { name: 'Image', value: 'image' },
  ],
  default: 'text',
};

/**
 * Watermark Text
 */
export const watermarkTextProperty: INodeProperties = {
  displayName: 'Watermark Text',
  name: 'watermarkText',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['text'],
    },
  },
  default: 'CONFIDENTIAL',
  description: 'Text to use as watermark',
};

/**
 * Watermark Image URL
 */
export const watermarkImageUrlProperty: INodeProperties = {
  displayName: 'Watermark Image URL',
  name: 'watermarkImageUrl',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['image'],
    },
  },
  default: '',
  placeholder: 'https://example.com/logo.png',
  description: 'Public URL of the watermark image (PNG or JPG)',
};

/**
 * Watermark Position
 */
export const watermarkPositionProperty: INodeProperties = {
  displayName: 'Position',
  name: 'watermarkPosition',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
    },
  },
  options: [
    { name: 'Bottom Center', value: 'bottom-center' },
    { name: 'Bottom Left', value: 'bottom-left' },
    { name: 'Bottom Right', value: 'bottom-right' },
    { name: 'Center', value: 'center' },
    { name: 'Top Center', value: 'top-center' },
    { name: 'Top Left', value: 'top-left' },
    { name: 'Top Right', value: 'top-right' },
  ],
  default: 'center',
};

/**
 * Watermark Opacity
 */
export const watermarkOpacityProperty: INodeProperties = {
  displayName: 'Opacity',
  name: 'watermarkOpacity',
  type: 'number',
  typeOptions: {
    minValue: 0,
    maxValue: 1,
    numberStepSize: 0.1,
  },
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
    },
  },
  default: 0.3,
  description: 'Watermark transparency (0 = invisible, 1 = opaque)',
};

/**
 * Watermark Rotation
 */
export const watermarkRotationProperty: INodeProperties = {
  displayName: 'Rotation (Degrees)',
  name: 'watermarkRotation',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['text'],
    },
  },
  default: -45,
  description: 'Rotation angle for text watermark',
};

/**
 * Watermark Font Size
 */
export const watermarkFontSizeProperty: INodeProperties = {
  displayName: 'Font Size',
  name: 'watermarkFontSize',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['text'],
    },
  },
  default: 48,
  description: 'Font size for text watermark in points',
};

/**
 * Watermark Color
 */
export const watermarkColorProperty: INodeProperties = {
  displayName: 'Color',
  name: 'watermarkColor',
  type: 'color',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['text'],
    },
  },
  default: '#000000',
  placeholder: '#FF0000',
  description: 'Text color in hex format',
};

/**
 * Watermark Width (for image)
 */
export const watermarkWidthProperty: INodeProperties = {
  displayName: 'Width (Points)',
  name: 'watermarkWidth',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['image'],
    },
  },
  default: 0,
  description: 'Width of watermark image in points (0 = auto)',
};

/**
 * Watermark Height (for image)
 */
export const watermarkHeightProperty: INodeProperties = {
  displayName: 'Height (Points)',
  name: 'watermarkHeight',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
      watermarkType: ['image'],
    },
  },
  default: 0,
  description: 'Height of watermark image in points (0 = auto)',
};

/**
 * Watermark Pages
 */
export const watermarkPagesProperty: INodeProperties = {
  displayName: 'Pages',
  name: 'watermarkPages',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['documentManagement'],
      operation: ['watermark'],
    },
  },
  default: 'all',
  placeholder: 'all, 1,3,5, or 1-5',
  description: 'Which pages to watermark: "all", specific pages "1,3,5", or range "1-5"',
};
