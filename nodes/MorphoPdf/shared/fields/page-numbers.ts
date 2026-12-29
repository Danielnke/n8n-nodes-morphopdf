import type { INodeProperties } from 'n8n-workflow';

const displayOptions = { show: { resource: ['documentManagement'], operation: ['addPageNumbers'] } };

export const numberingFields: INodeProperties[] = [
  {
    displayName: 'Number Format', name: 'numberFormat', type: 'options', displayOptions,
    options: [
      { name: '1', value: 'number' }, { name: '1 of 10', value: 'number-of-total' },
      { name: 'Page 1', value: 'page' }, { name: 'Page 1 of 10', value: 'page-of-total' },
    ],
    default: 'number', description: 'The total is the last number printed in the sequence',
  },
  {
    displayName: 'Position', name: 'numberPosition', type: 'options', displayOptions,
    options: [
      { name: 'Bottom Center', value: 'bottom-center' }, { name: 'Bottom Left', value: 'bottom-left' },
      { name: 'Bottom Right', value: 'bottom-right' }, { name: 'Center', value: 'center' },
      { name: 'Middle Left', value: 'middle-left' }, { name: 'Middle Right', value: 'middle-right' },
      { name: 'Top Center', value: 'top-center' }, { name: 'Top Left', value: 'top-left' },
      { name: 'Top Right', value: 'top-right' },
    ],
    default: 'bottom-center',
  },
  {
    displayName: 'Pages', name: 'numberedPages', type: 'string', default: 'all', displayOptions,
    placeholder: 'e.g. 2-5,8', description: 'Use all, odd, even or a comma-separated list of pages and ranges. Unselected pages remain in the PDF.',
  },
  {
    displayName: 'Start Number', name: 'startNumber', type: 'number', displayOptions,
    default: 1, typeOptions: { minValue: 1, maxValue: 999999, numberPrecision: 0 },
    description: 'The first selected page gets this number',
  },
  {
    displayName: 'Skip First Page', name: 'skipFirstPage', type: 'boolean', displayOptions,
    default: false, description: 'Whether to exclude the first page of the PDF from numbering',
  },
  {
    displayName: 'Mirror Even Pages', name: 'mirrorEvenPages', type: 'boolean', displayOptions,
    default: false, description: 'Whether to switch left and right on even physical pages for double-sided printing',
  },
  {
    displayName: 'Appearance', name: 'numberAppearance', type: 'collection', displayOptions,
    placeholder: 'Add Setting', default: {},
    options: [
      { displayName: 'Color', name: 'color', type: 'color', default: '#000000', description: 'Six-digit hex color such as #224488' },
      { displayName: 'Font', name: 'font', type: 'options', default: 'sans', options: [
        { name: 'Monospace', value: 'mono' }, { name: 'Sans Serif', value: 'sans' }, { name: 'Serif', value: 'serif' },
      ] },
      { displayName: 'Font Size (Points)', name: 'fontSize', type: 'number', default: 12, typeOptions: { minValue: 6, maxValue: 72 } },
      { displayName: 'Horizontal Margin (Points)', name: 'marginX', type: 'number', default: 24, typeOptions: { minValue: 0, maxValue: 288 } },
      { displayName: 'Opacity', name: 'opacity', type: 'number', default: 1, typeOptions: { minValue: 0.01, maxValue: 1, numberStepSize: 0.01 } },
      { displayName: 'Vertical Margin (Points)', name: 'marginY', type: 'number', default: 24, typeOptions: { minValue: 0, maxValue: 288 } },
    ],
  },
];
