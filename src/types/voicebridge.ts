export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type StudioStep = 'ingest' | 'verify' | 'agent' | 'deploy';

export type DeployTab = 'chat' | 'microservice';

export type SdkLanguage = 'curl' | 'python' | 'ts';

export type ExecutionMode = 'simulated' | 'live';

export interface OrganizationProfile {
  name: string;
  slug: string;
  email: string;
  env: string;
}

export interface ApiParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  required: boolean;
  type: string;
  example: string | number | boolean;
  description?: string;
}

export interface SpecMetadata {
  title: string;
  version: string;
  description: string;
  baseUrl: string;
}

export interface EndpointTestResult {
  status: number;
  latencyMs: number;
  url: string;
  mode: ExecutionMode;
  responseJson: Record<string, unknown>;
  checkedAt: string;
}

export interface ResponseAnalysis {
  fields: string[];
  capabilities: string[];
  hasPii: boolean;
  isMutating: boolean;
  piiFields: string[];
}

export interface ToolConfig {
  name: string;
  docstring: string;
  approved: boolean;
}

export interface IngestedEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  summary: string;
  operationId: string;
  params: ApiParameter[];
  paramValues: Record<string, string>;
  requestBodyText: string;
  tested: boolean;
  testResult: EndpointTestResult | null;
  analysis: ResponseAnalysis | null;
  toolConfig: ToolConfig;
}

export interface AgentGuardrails {
  confirmWrites: boolean;
  redactPii: boolean;
  strictGrounding: boolean;
  maxCalls: number;
  blockedTopics: string[];
  fallbackMsg: string;
}

export interface AgentConfig {
  name: string;
  tone: 'Empathetic & Concise' | 'Formal Enterprise' | 'Friendly & Proactive' | 'Technical Specialist';
  role: string;
  companyContext: string;
  boundToolIds: string[];
  guardrails: AgentGuardrails;
  apiKey: string;
}

export interface ToolTrace {
  toolName: string;
  method: HttpMethod;
  path: string;
  args: Record<string, unknown>;
  latencyMs: number;
  status: number;
  guardrailChecks: string[];
  redactedApplied: boolean;
  responsePayload: Record<string, unknown>;
}

export interface PendingConfirmation {
  id: string;
  endpointId: string;
  toolName: string;
  method: HttpMethod;
  path: string;
  args: Record<string, unknown>;
  originalPrompt: string;
  resolved?: 'approved' | 'declined';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  trace?: ToolTrace;
  pendingConfirmation?: PendingConfirmation;
  guardrailBlocked?: {
    reason: string;
    matchedTopic: string;
  };
}

export interface MicroserviceResponse {
  request_id: string;
  organization: string;
  agent: {
    name: string;
    tone: string;
  };
  status: 'completed' | 'requires_confirmation' | 'blocked_by_guardrail' | 'no_tool_matched';
  reply: string;
  guardrails_evaluated: {
    confirm_writes: boolean;
    redact_pii: boolean;
    strict_grounding: boolean;
    blocked_topics_checked: number;
  };
  tool_trace: ToolTrace | null;
  pending_confirmation?: PendingConfirmation;
  latency_ms: number;
}
