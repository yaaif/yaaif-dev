export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type AuthMode = 'none' | 'bearer' | 'platform-key';

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface RequestDefinition {
  id: string;
  name: string;
  description: string;
  method: HttpMethod;
  path: string;
  auth?: AuthMode;
  headers?: Array<Omit<KeyValue, 'id'>>;
  query?: Array<Omit<KeyValue, 'id'>>;
  body?: string;
  docsPath: string;
  mutationNote?: string;
}

export interface ApiCollection {
  id: string;
  name: string;
  shortName: string;
  description: string;
  requests: RequestDefinition[];
}

export interface ConnectionSettings {
  baseUrl: string;
  tenantId: string;
  authMode: AuthMode;
  credential: string;
  sendTenantHeader: boolean;
}

export interface RequestDraft {
  definitionId: string;
  name: string;
  method: HttpMethod;
  path: string;
  auth: AuthMode | 'inherit';
  headers: KeyValue[];
  query: KeyValue[];
  body: string;
}

export interface ConsoleVariables {
  [key: string]: string;
}

export interface PreparedRequest {
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  body?: string;
}

export interface ResponseRecord {
  id: string;
  requestName: string;
  method: HttpMethod;
  url: string;
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: Array<[string, string]>;
  body: string;
  contentType: string;
  receivedAt: number;
}

export interface RequestFailure {
  message: string;
  kind: 'validation' | 'network' | 'timeout' | 'aborted';
}
