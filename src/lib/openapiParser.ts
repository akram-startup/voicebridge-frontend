import { load as loadYaml } from 'js-yaml';
import type {
  ApiParameter,
  HttpMethod,
  IngestedEndpoint,
  SpecMetadata,
} from '../types/voicebridge';
import {
  getResolvedRequestBodySchema,
  generateDefaultBodyFromSchema,
  resolveRequestBodyWithLLM,
  setLLMConfig
} from './llmSchemaResolver';

export interface ParsedOpenApiResult {
  meta: SpecMetadata;
  endpoints: IngestedEndpoint[];
}

export function toSnakeCase(str: string): string {
  return (
    String(str || 'api_tool')
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase() || 'custom_api_tool'
  );
}

export function inferDefaultParamValue(
  name: string,
  type?: string,
): string | number | boolean {
  const n = String(name || '').toLowerCase();
  if (n.includes('order')) return 'ORD-9042';
  if (n.includes('sku')) return 'SKU-AIRPODS-PRO';
  if (n.includes('warehouse')) return 'US-EAST';
  if (n.includes('account')) return 'ACC-7741';
  if (n.includes('card')) return 'CARD-4242';
  if (n.includes('special')) return 'cardiology';
  if (n.includes('date')) return '2026-12-03';
  if (n.includes('patient')) return 'Jordan Lee';
  if (n.includes('slot')) return 'SLOT-1030AM';
  if (n.includes('limit')) return 5;
  if (n.includes('reason')) return 'Delayed shipment beyond 48 hours';
  if (type === 'number') return 49.99;
  if (type === 'integer') return 10;
  if (type === 'boolean') return true;
  return 'sample_value';
}

interface RawSchema {
  type?: string;
  example?: string | number | boolean;
  properties?: Record<string, RawSchema>;
}

interface RawParam {
  name?: string;
  in?: 'path' | 'query' | 'header' | 'cookie';
  required?: boolean;
  description?: string;
  example?: string | number | boolean;
  schema?: RawSchema;
}

interface RawOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: RawParam[];
  requestBody?: {
    content?: {
      'application/json'?: {
        schema?: RawSchema;
      };
    };
  };
}

interface RawOpenApiDoc {
  openapi?: string;
  swagger?: string;
  info?: {
    title?: string;
    version?: string;
    description?: string;
  };
  servers?: Array<{ url?: string }>;
  paths?: Record<string, Record<string, unknown>>;
}

const SUPPORTED_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export function parseOpenApiSpec(rawText: string): ParsedOpenApiResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Specification input is empty. Paste OpenAPI YAML or JSON.');
  }

  let doc: RawOpenApiDoc;
  try {
    doc = (trimmed.startsWith('{') ? JSON.parse(trimmed) : loadYaml(trimmed)) as RawOpenApiDoc;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML/JSON syntax: ${message}`);
  }

  if (!doc || typeof doc !== 'object' || !doc.paths || typeof doc.paths !== 'object') {
    throw new Error('OpenAPI specification must include a top-level "paths" object.');
  }

  const meta: SpecMetadata = {
    title: doc.info?.title || 'Custom Organization API',
    version: doc.info?.version || '1.0.0',
    description: doc.info?.description || 'Ingested OpenAPI service specification.',
    baseUrl: (Array.isArray(doc.servers) && doc.servers[0]?.url) || 'https://api.example.com/v1',
  };

  const endpoints: IngestedEndpoint[] = [];

  for (const [path, pathItem] of Object.entries(doc.paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    const sharedParams = Array.isArray(pathItem.parameters) ? (pathItem.parameters as RawParam[]) : [];

    for (const method of SUPPORTED_METHODS) {
      const op = pathItem[method.toLowerCase()] as RawOperation | undefined;
      if (!op || typeof op !== 'object') continue;

      const opParams = Array.isArray(op.parameters) ? op.parameters : [];
      const mergedMap = new Map<string, ApiParameter>();

      for (const rawParam of [...sharedParams, ...opParams]) {
        if (!rawParam?.name) continue;
        const paramType = rawParam.schema?.type || 'string';
        const example =
          rawParam.schema?.example ??
          rawParam.example ??
          inferDefaultParamValue(rawParam.name, paramType);

        mergedMap.set(`${rawParam.in || 'query'}:${rawParam.name}`, {
          name: rawParam.name,
          in: rawParam.in || 'query',
          required: Boolean(rawParam.required),
          type: paramType,
          example,
          description: rawParam.description,
        });
      }

      const params = Array.from(mergedMap.values());

      let defaultBody: Record<string, unknown> | null = null;

      // Try deterministic parsing first
      const bodyProps = op.requestBody?.content?.['application/json']?.schema?.properties;
      if (bodyProps && typeof bodyProps === 'object') {
        defaultBody = {};
        for (const [propName, propSchema] of Object.entries(bodyProps)) {
          defaultBody[propName] =
            propSchema?.example ?? inferDefaultParamValue(propName, propSchema?.type);
        }
      } else {
        // Try LLM-assisted resolution for $ref schemas
        const fullSpec = doc as Record<string, unknown>;
        const rawOperation = op as Record<string, unknown>;

        // Try to resolve $ref schema
        const resolvedSchema = getResolvedRequestBodySchema(fullSpec, rawOperation);
        if (resolvedSchema && resolvedSchema.properties) {
          defaultBody = generateDefaultBodyFromSchema(resolvedSchema);
        } else if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
          // Last resort: use empty object to avoid generic fallback
          defaultBody = {};
        }
      }

      const opId =
        op.operationId ||
        `${method.toLowerCase()}_${path.replace(/[{}]/g, '').replace(/\//g, '_')}`;
      const snakeName = toSnakeCase(opId);

      const summary = op.summary || op.description || `${method} ${path}`;

      endpoints.push({
        id: `${method}:${path}`,
        method,
        path,
        summary,
        operationId: opId,
        params,
        paramValues: Object.fromEntries(params.map((p) => [p.name, String(p.example)])),
        requestBodyText: defaultBody ? JSON.stringify(defaultBody, null, 2) : '',
        tested: false,
        testResult: null,
        analysis: null,
        toolConfig: {
          name: snakeName,
          docstring: `${summary}. Parameters: ${
            params.map((p) => `${p.name} (${p.type})`).join(', ') || 'none'
          }. Run a connection check to enrich this docstring with verified response fields.`,
          approved: false,
        },
      });
    }
  }

  if (endpoints.length === 0) {
    throw new Error('No HTTP operations (GET, POST, PUT, PATCH, DELETE) were found under "paths".');
  }

  return { meta, endpoints };
}
