/**
 * LLM-assisted schema resolver for OpenAPI specs
 * Used when deterministic parsing fails to resolve $ref or complex schemas
 */

interface LLMConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

let llmConfig: LLMConfig = {};

export function configureLLM(config: LLMConfig) {
  llmConfig = config;
}

export function setLLMConfig(config: LLMConfig) {
  llmConfig = config;
}

interface SchemaObject {
  $ref?: string;
  properties?: Record<string, unknown>;
  type?: string;
  format?: string;
  enum?: string[];
  example?: unknown;
  [key: string]: unknown;
}

interface RequestBodyContent {
  schema?: SchemaObject;
}

interface RequestBody {
  content?: {
    'application/json'?: RequestBodyContent;
  };
}

interface OperationObject {
  method?: string;
  path?: string;
  summary?: string;
  operationId?: string;
  requestBody?: RequestBody;
}

/**
 * Uses LLM to extract request body schema from OpenAPI spec when deterministic parsing fails
 */
export async function resolveRequestBodyWithLLM(
  spec: Record<string, unknown>,
  operation: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  const op = operation as OperationObject;
  const requestBody = op.requestBody;
  if (!requestBody) return null;

  const content = requestBody.content;
  if (!content) return null;

  const jsonContent = content['application/json'];
  if (!jsonContent) return null;

  const schema = jsonContent.schema;
  if (!schema) return null;

  // If schema has $ref, resolve it from components
  if (typeof schema.$ref === 'string') {
    const resolvedSchema = resolveSchemaRef(spec, schema.$ref);
    if (resolvedSchema) {
      return generateDefaultBodyFromSchema(resolvedSchema);
    }
  }

  // If schema has properties directly
  if (schema.properties) {
    return generateDefaultBodyFromSchema(schema);
  }

  // Try LLM to understand the schema
  return await generateDefaultBodyWithLLM(schema, operation);
}

export function generateDefaultBodyFromSchema(
  schema: SchemaObject
): Record<string, unknown> {
  const properties = schema.properties;
  if (!properties) return {};

  const body: Record<string, unknown> = {};

  for (const [propName, propSchema] of Object.entries(properties)) {
    const prop = propSchema as SchemaObject;
    body[propName] = prop.example ?? inferDefaultFromSchema(prop, propName);
  }

  return body;
}

function inferDefaultFromSchema(prop: SchemaObject, propName: string): unknown {
  const type = prop.type as string | undefined;
  const format = prop.format as string | undefined;
  const enumValues = prop.enum as string[] | undefined;
  const example = prop.example;

  if (example !== undefined) return example;
  if (enumValues && enumValues.length > 0) return enumValues[0];

  switch (type) {
    case 'string':
      if (format === 'date') return '2026-06-23';
      if (format === 'date-time') return '2026-06-23T10:30:00Z';
      if (propName.toLowerCase().includes('email')) return 'user@example.com';
      if (propName.toLowerCase().includes('name')) return 'Sample Name';
      return 'sample_string';
    case 'integer':
    case 'number':
      if (propName.toLowerCase().includes('price') || propName.toLowerCase().includes('amount')) return 100.0;
      if (propName.toLowerCase().includes('quantity') || propName.toLowerCase().includes('qty')) return 1;
      if (propName.toLowerCase().includes('limit')) return 20;
      if (propName.toLowerCase().includes('id')) return 1;
      return 1;
    case 'boolean':
      return true;
    case 'array':
      return [];
    default:
      return 'sample_value';
  }
}

async function generateDefaultBodyWithLLM(
  schema: SchemaObject,
  operation: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  if (!llmConfig.apiKey) {
    console.warn('LLM not configured, falling back to basic defaults');
    return null;
  }

  try {
    const op = operation as OperationObject;
    const prompt = `Given this OpenAPI request body schema and operation context, generate a valid example JSON request body with realistic values.

Schema:
${JSON.stringify(schema, null, 2)}

Operation:
${JSON.stringify({
  method: op.method,
  path: op.path,
  summary: op.summary,
  operationId: op.operationId
}, null, 2)}

Return ONLY a valid JSON object with realistic example values. Use proper formats (ISO dates, realistic emails, etc.).`;

    const response = await fetch(`${llmConfig.baseUrl || 'https://api.openai.com/v1'}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${llmConfig.apiKey}`
      },
      body: JSON.stringify({
        model: llmConfig.model || 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an API expert. Generate valid JSON request bodies from OpenAPI schemas.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (content) {
      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    }
  } catch (error) {
    console.error('LLM schema resolution failed:', error);
  }

  return null;
}

/**
 * Resolve schema $ref to actual schema object
 */
export function resolveSchemaRef(
  spec: Record<string, unknown>,
  ref: string
): SchemaObject | null {
  if (!ref.startsWith('#/components/schemas/')) return null;

  const refPath = ref.replace('#/components/schemas/', '');
  const components = spec.components as Record<string, unknown> | undefined;
  const schemas = components?.schemas as Record<string, SchemaObject> | undefined;

  return schemas?.[refPath] ?? null;
}

/**
 * Get the full resolved schema for a requestBody, handling $ref
 */
export function getResolvedRequestBodySchema(
  spec: Record<string, unknown>,
  operation: Record<string, unknown>
): SchemaObject | null {
  const op = operation as OperationObject;
  const requestBody = op.requestBody;
  if (!requestBody) return null;

  const content = requestBody.content;
  if (!content) return null;

  const jsonContent = content['application/json'];
  if (!jsonContent) return null;

  const schema = jsonContent.schema;
  if (!schema) return null;

  // If $ref, resolve it
  if (typeof schema.$ref === 'string') {
    return resolveSchemaRef(spec, schema.$ref);
  }

  return schema as SchemaObject;
}