import type { IExecuteFunctions, INodeExecutionData, INodeProperties } from 'n8n-workflow';
import { MorphoPdfError } from '../../shared/errors';
import { getInputFile, morphoPdfApiRequest, prepareOutput } from '../../shared/helpers';
import { readPageResult } from '../../shared/page-result';

export const flattenModeField: INodeProperties = {
  displayName: 'Flatten',
  name: 'flattenMode',
  type: 'options',
  displayOptions: { show: { resource: ['documentManagement'], operation: ['flatten'] } },
  options: [
    { name: 'Fields and Annotations', value: 'all', description: 'Make form answers and visible markup part of the pages' },
    { name: 'Form Fields Only', value: 'forms', description: 'Keep annotations interactive' },
    { name: 'Annotations Only', value: 'annotations', description: 'Keep form fields interactive' },
  ],
  default: 'all',
  description: 'Apply to the whole document. Use an unsigned PDF and keep the editable original.',
};

export async function executeFlatten(
  this: IExecuteFunctions, itemIndex: number,
): Promise<INodeExecutionData> {
  const mode = this.getNodeParameter('flattenMode', itemIndex, 'all');
  const input = this.getNodeParameter('inputMethod', itemIndex, 'url');
  const output = this.getNodeParameter('outputType', itemIndex, 'url');
  if ((mode !== 'all' && mode !== 'forms' && mode !== 'annotations') ||
      (input !== 'url' && input !== 'binary') || (output !== 'url' && output !== 'binary')) {
    throw new MorphoPdfError('INVALID_FLATTEN_OPTIONS', 'Choose a supported flatten mode, input and output type.');
  }
  const source = input === 'binary' ? await getInputFile.call(this, itemIndex, 'binary') : null;
  const response = await morphoPdfApiRequest.call(
    this, 'POST', '/pdf/flatten',
    source ? undefined : { url: this.getNodeParameter('fileUrl', itemIndex), mode },
    source ? { file: { value: source.content, options: { filename: source.fileName, contentType: 'application/pdf' } }, mode } : undefined,
    output === 'binary' ? { delivery: 'inline' } : undefined, output,
  );
  const { count, fail, pageCount, outputSize } = readPageResult(response, output);
  const fieldsFlattened = count('fieldsFlattened', 'x-fields-flattened');
  const annotationsFlattened = count('annotationsFlattened', 'x-annotations-flattened');
  if (fieldsFlattened + annotationsFlattened === 0 || fieldsFlattened + annotationsFlattened > 10_000 ||
      (mode === 'forms' && annotationsFlattened !== 0) || (mode === 'annotations' && fieldsFlattened !== 0)) fail();
  const result = await prepareOutput.call(this, itemIndex, response, 'flattened.pdf', 'application/pdf', output);
  return { ...result, json: { ...result.json, pageCount, fieldsFlattened, annotationsFlattened, outputSize } };
}
