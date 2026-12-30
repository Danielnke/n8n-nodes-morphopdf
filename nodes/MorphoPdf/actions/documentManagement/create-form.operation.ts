import type { IExecuteFunctions, INodeExecutionData, INodeProperties } from 'n8n-workflow';
import { MorphoPdfError } from '../../shared/errors';
import { inputMethodProperty } from '../../shared/fields/common';
import { readBlankForm, validateArtwork, validateFormFields, validateLabelLinks, type FormField, type PageArt } from '../../shared/form-schema';
import { getInputFile, morphoPdfApiRequest, prepareOutput } from '../../shared/helpers';
import { readPageResult } from '../../shared/page-result';

export const formInputMethod: INodeProperties = {
  ...inputMethodProperty,
  displayOptions: { show: { resource: ['documentManagement'], operation: ['createForm'] } },
  description: 'Start from scratch or use an existing PDF',
  options: [
    ...(inputMethodProperty.options ?? []),
    { name: 'Blank Pages', value: 'blank', description: 'Build a form from a design without a source PDF' },
  ],
};

export const formFields: INodeProperties = {
  displayName: 'Form Fields',
  name: 'formFields',
  type: 'json',
  required: true,
  default: '[]',
  displayOptions: { show: { resource: ['documentManagement'], operation: ['createForm'] } },
  description: 'Paste an exported field list or design with artwork. Use Blank Pages for a complete design with page settings.',
  hint: 'Use Export design or Export fields in PDF Form Creator. <a href="https://docs.morphopdf.com/api-reference/document-management/create-form" target="_blank">Field format</a>',
};

function parseFields(raw: unknown, fromScratch: boolean) {
  let fields: unknown;
  try {
    fields = JSON.parse(typeof raw === 'string' ? raw : JSON.stringify(raw));
  } catch {
    throw new MorphoPdfError('INVALID_FORM_FIELDS', 'Enter valid JSON for the form.');
  }
  const design = fields && typeof fields === 'object' && !Array.isArray(fields) ? fields : null;
  const keys = fromScratch ? ['blank', 'fields', 'artwork'] : ['fields', 'artwork'];
  if (design && (!('fields' in design) || Object.keys(design).some(key => !keys.includes(key)))) {
    throw new MorphoPdfError(fromScratch ? 'INVALID_BLANK_FORM' : 'INVALID_FORM_FIELDS',
      'Use a matching form design. Only Blank Pages accepts page settings.');
  }
  const blank = fromScratch ? readBlankForm(design && 'blank' in design ? design.blank : {}) : undefined;
  if (fromScratch && !blank) throw new MorphoPdfError('INVALID_BLANK_FORM', 'Check the page settings and labels.');
  if (design && 'fields' in design) fields = design.fields;
  const problem = validateFormFields(fields, blank?.pages);
  if (problem) throw new MorphoPdfError('INVALID_FORM_FIELDS', problem);
  const artwork = design && 'artwork' in design ? design.artwork : undefined;
  if (artwork !== undefined) {
    const invalid = validateArtwork(artwork, blank?.pages);
    if (invalid) throw new MorphoPdfError('INVALID_FORM_ARTWORK', invalid);
  }
  const links = validateLabelLinks(fields as FormField[], blank ?? undefined, artwork as PageArt[] | undefined);
  if (links) throw new MorphoPdfError('INVALID_FORM_FIELDS', links);
  return { fields: fields as FormField[], blank, artwork: artwork as PageArt[] | undefined };
}

export async function executeCreateForm(
  this: IExecuteFunctions, itemIndex: number,
): Promise<INodeExecutionData> {
  const input = this.getNodeParameter('inputMethod', itemIndex, 'url');
  const output = this.getNodeParameter('outputType', itemIndex, 'url');
  if ((input !== 'url' && input !== 'binary' && input !== 'blank') || (output !== 'url' && output !== 'binary')) {
    throw new MorphoPdfError('INVALID_FORM_OPTIONS', 'Choose a supported input and output type.');
  }
  const { fields, blank, artwork } = parseFields(this.getNodeParameter('formFields', itemIndex, '[]'), input === 'blank');
  const source = input === 'binary' ? await getInputFile.call(this, itemIndex, 'binary') : null;
  const response = await morphoPdfApiRequest.call(
    this, 'POST', '/pdf/create-form',
    source ? undefined : blank ? { blank, fields, artwork } : { url: this.getNodeParameter('fileUrl', itemIndex), fields, artwork },
    source ? {
      file: { value: source.content, options: { filename: source.fileName, contentType: 'application/pdf' } },
      fields: JSON.stringify(fields),
      ...(artwork && { artwork: JSON.stringify(artwork) }),
    } : undefined,
    output === 'binary' ? { delivery: 'inline' } : undefined, output,
  );
  const { count, fail, pageCount, outputSize } = readPageResult(response, output);
  const fieldCount = count('fieldCount', 'x-field-count');
  const widgetCount = count('widgetCount', 'x-widget-count');
  if ((blank && blank.pages !== pageCount) || widgetCount !== fields.length || fieldCount !== new Set(fields.map(field => field.name)).size ||
    artwork?.some(item => item.page > pageCount) || fields.some(field => field.page > pageCount)) fail();
  const result = await prepareOutput.call(this, itemIndex, response, 'fillable.pdf', 'application/pdf', output);
  return { ...result, json: { ...result.json, pageCount, fieldCount, widgetCount, outputSize } };
}
