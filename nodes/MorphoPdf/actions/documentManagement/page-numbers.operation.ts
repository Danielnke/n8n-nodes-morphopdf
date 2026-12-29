import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { MorphoPdfError } from '../../shared/errors';
import { getInputFile, morphoPdfApiRequest, prepareOutput } from '../../shared/helpers';
import { readPageResult } from '../../shared/page-result';

export async function executePageNumbers(
  this: IExecuteFunctions, itemIndex: number,
): Promise<INodeExecutionData> {
  const input = this.getNodeParameter('inputMethod', itemIndex, 'url');
  const output = this.getNodeParameter('outputType', itemIndex, 'url');
  if ((input !== 'url' && input !== 'binary') || (output !== 'url' && output !== 'binary')) {
    throw new MorphoPdfError('INVALID_PAGE_NUMBER_OPTIONS', 'Choose a supported input and output type.');
  }
  const style = this.getNodeParameter('numberAppearance', itemIndex, {}) as IDataObject;
  // Limit expression-supplied collections to documented appearance fields.
  const options = {
    numberFormat: this.getNodeParameter('numberFormat', itemIndex, 'number'),
    position: this.getNodeParameter('numberPosition', itemIndex, 'bottom-center'),
    startNumber: this.getNodeParameter('startNumber', itemIndex, 1),
    pages: this.getNodeParameter('numberedPages', itemIndex, 'all'),
    skipFirstPage: this.getNodeParameter('skipFirstPage', itemIndex, false),
    mirrorEvenPages: this.getNodeParameter('mirrorEvenPages', itemIndex, false),
    font: style.font, fontSize: style.fontSize, color: style.color,
    opacity: style.opacity, marginX: style.marginX, marginY: style.marginY,
  };
  const source = input === 'binary' ? await getInputFile.call(this, itemIndex, 'binary') : null;
  const response = await morphoPdfApiRequest.call(
    this, 'POST', '/pdf/page-numbers',
    source ? undefined : { url: this.getNodeParameter('fileUrl', itemIndex), options },
    source ? {
      file: { value: source.content, options: { filename: source.fileName, contentType: 'application/pdf' } },
      options: JSON.stringify(options),
    } : undefined,
    output === 'binary' ? { delivery: 'inline' } : undefined, output,
  );
  const { count, fail, pageCount, outputSize } = readPageResult(response, output);
  const pagesNumbered = count('pagesNumbered', 'x-pages-numbered');
  const adjustedPages = count('adjustedPages', 'x-adjusted-pages');
  if (!pagesNumbered || pagesNumbered > pageCount || adjustedPages > pagesNumbered) fail();
  const result = await prepareOutput.call(this, itemIndex, response, 'numbered.pdf', 'application/pdf', output);
  return { ...result, json: { ...result.json, pageCount, pagesNumbered, adjustedPages, outputSize } };
}
