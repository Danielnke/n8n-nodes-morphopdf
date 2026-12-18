import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class MorphoPdfApi implements ICredentialType {
  name = 'morphoPdfApi';
  displayName = 'MorphoPDF API';
  documentationUrl = 'https://docs.morphopdf.com/authentication';
  icon = 'file:../nodes/MorphoPdf/morphopdf.svg' as const;

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description: 'Your MorphoPDF API key starts with pk_ followed by 32 hex characters',
      placeholder: 'pk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials?.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: 'https://api.morphopdf.com/v1',
      url: '/rate-limit-status',
      method: 'GET',
      disableFollowRedirect: true,
    },
    rules: [{
      type: 'responseCode',
      properties: {
        value: 404,
        message: 'MorphoPDF credential verification is currently unavailable. This response does not indicate whether your key is valid.',
      },
    }],
  };
}
