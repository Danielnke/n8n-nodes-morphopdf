import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { getInputFile, morphoPdfApiRequest } from './helpers';
import { prepareJsonOutput } from './output';

export async function executeFileUtility(
  this: IExecuteFunctions,
  itemIndex: number,
  endpoint: '/pdf/generate-previews' | '/pdf/scan/excel',
): Promise<INodeExecutionData> {
  const inputMethod = this.getNodeParameter('inputMethod', itemIndex, 'url') as string;
  if (inputMethod === 'url') {
    const url = this.getNodeParameter('fileUrl', itemIndex) as string;
    return prepareJsonOutput(itemIndex,
      await morphoPdfApiRequest.call(this, 'POST', endpoint, { url }, undefined, undefined, 'json'));
  }
  const input = await getInputFile.call(this, itemIndex);
  return prepareJsonOutput(itemIndex,
    await morphoPdfApiRequest.call(this, 'POST', endpoint, undefined, {
      file: { value: input.content, options: { filename: input.fileName, contentType: input.mimeType } },
    }, undefined, 'json'));
}
