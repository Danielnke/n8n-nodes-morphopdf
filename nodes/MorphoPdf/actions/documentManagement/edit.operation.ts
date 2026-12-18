import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { getInputFile, morphoPdfApiRequest, prepareOutput } from '../../shared/helpers';

export async function executeEdit(
  this: IExecuteFunctions,
  itemIndex: number,
): Promise<INodeExecutionData> {
  const inputMethod = this.getNodeParameter('inputMethod', itemIndex, 'url') as string;
  const outputType = this.getNodeParameter('outputType', itemIndex, 'url') as 'binary' | 'url';
  const coordinateSpace = this.getNodeParameter('editCoordinateSpace', itemIndex, 'media') as string;
  const source = this.getNodeParameter('edits', itemIndex);
  let edits: unknown;
  try {
    edits = typeof source === 'string' ? JSON.parse(source) : source;
  } catch {
    throw new Error('Edits must be a valid JSON array.');
  }
  if (!Array.isArray(edits) || edits.length === 0 || edits.length > 180) {
    throw new Error('Provide between 1 and 180 PDF edits.');
  }

  let response: Awaited<ReturnType<typeof morphoPdfApiRequest>>;
  if (inputMethod === 'url') {
    const url = this.getNodeParameter('fileUrl', itemIndex) as string;
    response = await morphoPdfApiRequest.call(this, 'POST', '/pdf/edit',
      { url, coordinateSpace, edits }, undefined, undefined, outputType);
  } else {
    const input = await getInputFile.call(this, itemIndex);
    response = await morphoPdfApiRequest.call(this, 'POST', '/pdf/edit', undefined, {
      file: { value: input.content, options: { filename: input.fileName, contentType: input.mimeType } },
      coordinateSpace,
      edits: JSON.stringify(edits),
    }, undefined, outputType);
  }
  return prepareOutput.call(this, itemIndex, response, 'edited.pdf', 'application/pdf', outputType);
}
