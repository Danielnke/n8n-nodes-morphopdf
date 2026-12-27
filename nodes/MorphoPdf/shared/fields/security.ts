import type { INodeProperties } from 'n8n-workflow';

/**
 * User Password (for protect)
 */
export const userPasswordProperty: INodeProperties = {
  displayName: 'User Password',
  name: 'userPassword',
  type: 'string',
  typeOptions: { password: true },
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: '',
  description: 'Password required to open the PDF',
};

/**
 * Owner Password (for protect)
 */
export const ownerPasswordProperty: INodeProperties = {
  displayName: 'Owner Password',
  name: 'ownerPassword',
  type: 'string',
  typeOptions: { password: true },
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: '',
  description: 'Password required to edit permissions (optional)',
};

/**
 * Password (for unlock)
 */
export const passwordProperty: INodeProperties = {
  displayName: 'Password',
  name: 'password',
  type: 'string',
  typeOptions: { password: true },
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['unlock'],
    },
  },
  default: '',
  required: true,
  description: 'Password to unlock the PDF',
};

/**
 * Signature Image URL
 */
export const signatureImageUrlProperty: INodeProperties = {
  displayName: 'Signature Image URL',
  name: 'signatureImageUrl',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: '',
  required: true,
  placeholder: 'https://example.com/signature.png',
  description: 'Public URL of the signature image (PNG or JPG)',
};

/**
 * Signature Page
 */
export const signaturePageProperty: INodeProperties = {
  displayName: 'Page Number',
  name: 'signaturePage',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: 1,
  description: 'Page number to place the signature on (1-based)',
};

/**
 * Signature X Position
 */
export const signatureXProperty: INodeProperties = {
  displayName: 'X Position (Points)',
  name: 'signatureX',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: 100,
  description: 'Horizontal position of the signature from the left edge (in points)',
};

/**
 * Signature Y Position
 */
export const signatureYProperty: INodeProperties = {
  displayName: 'Y Position (Points)',
  name: 'signatureY',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: 100,
  description: 'Vertical position of the signature from the bottom edge (in points)',
};

/**
 * Signature Width
 */
export const signatureWidthProperty: INodeProperties = {
  displayName: 'Width (Points)',
  name: 'signatureWidth',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: 150,
  description: 'Width of the signature image (in points)',
};

/**
 * Signature Height
 */
export const signatureHeightProperty: INodeProperties = {
  displayName: 'Height (Points)',
  name: 'signatureHeight',
  type: 'number',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: 50,
  description: 'Height of the signature image (in points)',
};

/**
 * Signer Name - Required fallback if image fails
 */
export const signerNameProperty: INodeProperties = {
  displayName: 'Signer Name',
  name: 'signerName',
  type: 'string',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: '',
  required: true,
  placeholder: 'John Doe',
  description: 'Name of the signer (used as fallback if image embedding fails)',
};

/**
 * Signature Input Type - URL or Base64
 */
export const signatureInputTypeProperty: INodeProperties = {
  displayName: 'Signature Input Type',
  name: 'signatureInputType',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  options: [
    { name: 'Image URL', value: 'url', description: 'Provide a public URL to the signature image' },
    { name: 'Base64 Data', value: 'base64', description: 'Provide base64-encoded signature image' },
  ],
  default: 'url',
  description: 'How to provide the signature image',
};

/**
 * Signature Data - Base64 encoded signature image
 */
export const signatureDataProperty: INodeProperties = {
  displayName: 'Signature Image (Base64)',
  name: 'signatureData',
  type: 'string',
  typeOptions: {
    rows: 4,
  },
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
      signatureInputType: ['base64'],
    },
  },
  default: '',
  placeholder: 'iVBORw0KGgoAAAANSUhEUgAA...',
  description: 'Base64-encoded signature image (PNG or JPG)',
};

/**
 * Signatures JSON - Multi-page signature placements
 */
export const signaturesJsonProperty: INodeProperties = {
  displayName: 'Signature Placements (JSON)',
  name: 'signaturesJson',
  type: 'string',
  typeOptions: {
    rows: 4,
  },
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['sign'],
    },
  },
  default: '[{"page": 1, "x": 100, "y": 500, "width": 200, "height": 50}]',
  description: 'JSON array of signature placements. Each: { page, x, y, width, height }. Coordinates in points from top-left.',
  hint: 'Add multiple entries to sign on multiple pages in one operation.',
};

/**
 * Encryption Level
 */
export const encryptionLevelProperty: INodeProperties = {
  displayName: 'Encryption Level',
  name: 'encryptionLevel',
  type: 'options',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  options: [
    { name: '128-bit', value: '128' },
    { name: '256-Bit (Recommended)', value: '256' },
  ],
  default: '256',
  description: 'Encryption strength for the protected PDF',
};

/**
 * Permission: Modifying
 */
export const permModifyingProperty: INodeProperties = {
  displayName: 'Allow Modifying',
  name: 'permModifying',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to allow document modification',
};

/**
 * Permission: Copying
 */
export const permCopyingProperty: INodeProperties = {
  displayName: 'Allow Copying',
  name: 'permCopying',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to allow copying text and images',
};

/**
 * Permission: Annotating
 */
export const permAnnotatingProperty: INodeProperties = {
  displayName: 'Allow Annotating',
  name: 'permAnnotating',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to allow adding comments and annotations',
};

/**
 * Permission: Filling Forms
 */
export const permFillingFormsProperty: INodeProperties = {
  displayName: 'Allow Filling Forms',
  name: 'permFillingForms',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to allow filling in form fields',
};

/**
 * Permission: Content Accessibility
 */
export const permContentAccessibilityProperty: INodeProperties = {
  displayName: 'Allow Content Accessibility',
  name: 'permContentAccessibility',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to enable content access for screen readers',
};

/**
 * Permission: Document Assembly
 */
export const permDocumentAssemblyProperty: INodeProperties = {
  displayName: 'Allow Document Assembly',
  name: 'permDocumentAssembly',
  type: 'boolean',
  displayOptions: {
    show: {
      resource: ['securitySigning'],
      operation: ['protect'],
    },
  },
  default: true,
  description: 'Whether to allow inserting, rotating, or deleting pages',
};
