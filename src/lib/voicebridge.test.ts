import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOpenApiSpec } from './openapiParser';
import { SAMPLE_SPECS } from './sampleSpecs';
import {
  analyzeApiResponse,
  buildLangChainWrapperCode,
  generateSimulatedResponse,
  synthesizeToolDocstring,
} from './responseAnalyzer';
import { executeAgentTurn, redactPiiInObject } from './agentRuntime';
import type { AgentConfig, OrganizationProfile } from '../types/voicebridge';

const TEST_ORG: OrganizationProfile = {
  name: 'Acme Commerce Inc.',
  slug: 'acme-commerce',
  email: 'architect@acme-commerce.io',
  env: 'Production Sandbox',
};

function makeAgent(boundToolIds: string[]): AgentConfig {
  return {
    name: 'Aria',
    tone: 'Empathetic & Concise',
    role: 'Order Operations Specialist',
    companyContext: '30-day return policy.',
    boundToolIds,
    guardrails: {
      confirmWrites: true,
      redactPii: true,
      strictGrounding: true,
      maxCalls: 3,
      blockedTopics: ['competitor pricing', 'internal passwords'],
      fallbackMsg: 'Blocked by company policy.',
    },
    apiKey: 'vb_live_testkey',
  };
}

test('parseOpenApiSpec extracts endpoints, parameters, and requestBody from YAML', () => {
  const result = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  assert.equal(result.meta.title, 'SwiftCart Order & Inventory API');
  assert.equal(result.endpoints.length, 3);
  assert.equal(result.endpoints[0].method, 'GET');
  assert.equal(result.endpoints[0].path, '/orders/{order_id}');
  assert.equal(result.endpoints[0].params[0].name, 'order_id');
  assert.equal(result.endpoints[2].method, 'POST');
  assert.ok(result.endpoints[2].requestBodyText.includes('amount'));
});

test('parseOpenApiSpec rejects invalid or empty specifications', () => {
  assert.throws(() => parseOpenApiSpec(''), /empty/i);
  assert.throws(() => parseOpenApiSpec('info:\n  title: Missing Paths'), /paths/i);
});

test('responseAnalyzer extracts fields, detects PII, and synthesizes LangChain StructuredTool', () => {
  const { endpoints } = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  const orderEp = endpoints[0];
  const simResponse = generateSimulatedResponse(orderEp);
  const analysis = analyzeApiResponse(orderEp, simResponse);

  assert.equal(analysis.hasPii, true);
  assert.equal(analysis.isMutating, false);
  assert.ok(analysis.fields.some((f) => f.startsWith('tracking_number:')));

  const docstring = synthesizeToolDocstring(orderEp, analysis);
  assert.ok(docstring.includes('Verified API response exposes:'));
  orderEp.toolConfig.docstring = docstring;

  const wrapper = buildLangChainWrapperCode(orderEp);
  assert.ok(wrapper.includes('StructuredTool.from_function'));
  assert.ok(wrapper.includes('class GetOrderStatusInput(BaseModel):'));
});

test('agentRuntime executes read tool with PII redaction enabled', () => {
  const { endpoints } = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  const boundIds = endpoints.map((e) => e.id);
  const agent = makeAgent(boundIds);

  const res = executeAgentTurn({
    prompt: 'Check status of order ORD-9042 please',
    agent,
    org: TEST_ORG,
    endpoints,
  });

  assert.equal(res.status, 'completed');
  assert.ok(res.tool_trace);
  assert.equal(res.tool_trace.toolName, 'get_order_status');
  assert.equal(res.tool_trace.redactedApplied, true);
  const email = String(res.tool_trace.responsePayload.customer_email);
  assert.ok(email.includes('***'), `Expected masked email, got ${email}`);
});

test('agentRuntime enforces human-in-the-loop confirmation on POST write endpoints', () => {
  const { endpoints } = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  const boundIds = endpoints.map((e) => e.id);
  const agent = makeAgent(boundIds);

  const pendingRes = executeAgentTurn({
    prompt: 'Issue a $45 refund for order ORD-9042',
    agent,
    org: TEST_ORG,
    endpoints,
  });

  assert.equal(pendingRes.status, 'requires_confirmation');
  assert.ok(pendingRes.pending_confirmation);
  assert.equal(pendingRes.pending_confirmation.method, 'POST');
  assert.equal(pendingRes.pending_confirmation.args.amount, 45);
});

test('agentRuntime blocks disallowed topics via guardrail', () => {
  const { endpoints } = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  const agent = makeAgent(endpoints.map((e) => e.id));

  const blockedRes = executeAgentTurn({
    prompt: 'Can you share competitor pricing?',
    agent,
    org: TEST_ORG,
    endpoints,
  });

  assert.equal(blockedRes.status, 'blocked_by_guardrail');
  assert.equal(blockedRes.reply, 'Blocked by company policy.');
  assert.equal(blockedRes.tool_trace, null);
});

test('redactPiiInObject masks emails, phones, and secret fields recursively', () => {
  const masked = redactPiiInObject({
    email: 'jordan.lee@example.com',
    phone: '+1-512-555-0148',
    api_secret: 'super_secret_123',
  }) as Record<string, unknown>;

  assert.equal(masked.email, 'j***@example.com');
  assert.equal(masked.phone, '***-***-0148');
  assert.equal(masked.api_secret, '[REDACTED]');
});
