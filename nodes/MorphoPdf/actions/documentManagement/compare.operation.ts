import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeProperties } from 'n8n-workflow';
import { isCompareResult, MAX_COMPARE_PAGES } from '../../shared/compare-schema';
import { MorphoPdfError } from '../../shared/errors';
import { morphoPdfApiRequest, prepareOutput } from '../../shared/helpers';
import { readPageResult } from '../../shared/page-result';

const slots = ['original', 'revised'] as const;

export const compareInputs: INodeProperties[] = slots.flatMap((slot) => {
  const title = slot === 'original' ? 'Original' : 'Revised';
  const show = { resource: ['documentManagement'], operation: ['compare'] };
  return [
    {
      displayName: title + ' PDF URL',
      name: slot + 'Url',
      type: 'string',
      required: true,
      default: '',
      placeholder: 'https://example.com/' + slot + '.pdf',
      description: 'Direct public link to the ' + slot + ' PDF',
      displayOptions: { show: { ...show, inputMethod: ['url'] } },
    },
    {
      displayName: title + ' Binary Property',
      name: slot + 'BinaryProperty',
      type: 'string',
      required: true,
      default: slot,
      description: 'Binary property on this item containing the ' + slot + ' PDF',
      displayOptions: { show: { ...show, inputMethod: ['binary'] } },
    },
  ] satisfies INodeProperties[];
});

function invalid(message: string): never {
  throw new MorphoPdfError('INVALID_COMPARE_INPUT', message);
}

function publicUrl(value: string) {
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return value;
  } catch { /* Report invalid input without echoing a private URL. */ }
  return invalid('Use a direct HTTP or HTTPS link for each PDF, without embedded credentials.');
}

export async function executeCompare(
  this: IExecuteFunctions, itemIndex: number,
): Promise<INodeExecutionData> {
  const input = this.getNodeParameter('inputMethod', itemIndex, 'url');
  const output = this.getNodeParameter('outputType', itemIndex, 'url');
  if ((input !== 'url' && input !== 'binary') || (output !== 'url' && output !== 'binary')) {
    invalid('Choose URL or Binary Data for both input and output.');
  }
  const values = slots.map(slot => {
    const value = input === 'url' ? this.getNodeParameter(slot + 'Url', itemIndex, '')
      : this.getNodeParameter(slot + 'BinaryProperty', itemIndex, slot);
    if (typeof value !== 'string' || !value.trim()) invalid('Provide both the original and revised PDF.');
    return value.trim();
  });
  if (input === 'binary' && values[0] === values[1]) invalid('Choose two different binary properties on the same item.');

  const files = input === 'binary' ? await Promise.all(values.map(async (property, index) => {
    this.helpers.assertBinaryData(itemIndex, property);
    const value = await this.helpers.getBinaryDataBuffer(itemIndex, property);
    if (!value?.length || !value.subarray(0, 1024).includes('%PDF-')) invalid('Each input must be a nonempty PDF.');
    return { value, options: { filename: slots[index] + '.pdf', contentType: 'application/pdf' } };
  })) : undefined;

  const response = await morphoPdfApiRequest.call(this, 'POST', '/pdf/compare',
    files ? undefined : { urls: values.map(publicUrl) }, files ? { files } : undefined,
    output === 'binary' ? { delivery: 'inline' } : undefined, output);
  const { count, fail, pageCount, outputSize } = readPageResult(response, output);
  const originalPages = count('originalPages', 'x-original-pages');
  const revisedPages = count('revisedPages', 'x-revised-pages');
  const changedPages = count('changedPages', 'x-changed-pages');
  const changeCount = count('changeCount', 'x-change-count');
  const counts = { originalPages, revisedPages, pageCount, changedPages, changeCount };
  if (!originalPages || !revisedPages || Math.max(originalPages, revisedPages) > MAX_COMPARE_PAGES ||
      pageCount < Math.max(originalPages, revisedPages) || pageCount > originalPages + revisedPages ||
      changedPages < 2 * pageCount - originalPages - revisedPages || changedPages > pageCount ||
      changeCount < changedPages || changeCount > 64 * changedPages) fail();
  if (output === 'url' && !isCompareResult({ ...counts, pairs: (response.body as IDataObject).pairs })) fail();
  const result = await prepareOutput.call(this, itemIndex, response, 'comparison.pdf', 'application/pdf', output);
  return { ...result, json: { ...result.json, ...counts, outputSize } };
}
