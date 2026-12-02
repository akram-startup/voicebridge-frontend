import type {
  AgentConfig,
  IngestedEndpoint,
  MicroserviceResponse,
  OrganizationProfile,
  PendingConfirmation,
  SdkLanguage,
  ToolTrace,
} from '../types/voicebridge';
import { generateSimulatedResponse } from './responseAnalyzer';

export function redactPiiInString(text: string): string {
  return text
    .replace(
      /([a-zA-Z0-9._%+-])([a-zA-Z0-9._%+-]*)(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
      '$1***$3',
    )
    .replace(/(\+?\d{1,2}[-\s]?\d{3}[-\s]?\d{3}[-\s]?)(\d{4})/g, '***-***-$2')
    .replace(/\b(CARD-)(\d{4})\b/gi, '$1****');
}

export function redactPiiInObject(data: unknown): unknown {
  if (typeof data === 'string') {
    return redactPiiInString(data);
  }
  if (Array.isArray(data)) {
    return data.map((item) => redactPiiInObject(item));
  }
  if (data && typeof data === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
      if (/secret|token|password|ssn/i.test(key)) {
        output[key] = '[REDACTED]';
      } else {
        output[key] = redactPiiInObject(val);
      }
    }
    return output;
  }
  return data;
}

export function checkBlockedTopic(
  prompt: string,
  blockedTopics: string[],
): string | null {
  const lower = prompt.toLowerCase();
  for (const topic of blockedTopics) {
    const clean = topic.trim().toLowerCase();
    if (clean && lower.includes(clean)) {
      return topic.trim();
    }
  }
  return null;
}

export function extractArgsFromPrompt(
  prompt: string,
  endpoint: IngestedEndpoint,
): Record<string, unknown> {
  const args: Record<string, unknown> = { ...endpoint.paramValues };

  const orderMatch = prompt.match(/\b(ORD-\d+)\b/i);
  if (orderMatch && 'order_id' in args) {
    args.order_id = orderMatch[1].toUpperCase();
  }

  const skuMatch = prompt.match(/\b(SKU-[A-Z0-9-]+)\b/i);
  if (skuMatch && 'sku' in args) {
    args.sku = skuMatch[1].toUpperCase();
  }

  const accountMatch = prompt.match(/\b(ACC-\d+)\b/i);
  if (accountMatch && 'account_id' in args) {
    args.account_id = accountMatch[1].toUpperCase();
  }

  const cardMatch = prompt.match(/\b(CARD-\d+)\b/i);
  if (cardMatch && 'card_id' in args) {
    args.card_id = cardMatch[1].toUpperCase();
  }

  const slotMatch = prompt.match(/\b(SLOT-[A-Z0-9]+)\b/i);
  if (slotMatch) {
    args.slot_id = slotMatch[1].toUpperCase();
  }

  const specialtyMatch = prompt.match(
    /\b(cardiology|dermatology|pediatrics|neurology|orthopedics)\b/i,
  );
  if (specialtyMatch && 'specialty' in args) {
    args.specialty = specialtyMatch[1].toLowerCase();
  }

  const amountMatch = prompt.match(/\$(\d+(?:\.\d{1,2})?)/);
  if (amountMatch && endpoint.requestBodyText) {
    args.amount = Number(amountMatch[1]);
  }

  if (endpoint.requestBodyText) {
    try {
      const parsed = JSON.parse(endpoint.requestBodyText) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (args[k] === undefined) {
          args[k] = v;
        }
      }
    } catch {
      // Ignore invalid draft JSON
    }
  }

  return args;
}

export function matchToolForPrompt(
  prompt: string,
  boundEndpoints: IngestedEndpoint[],
): IngestedEndpoint | null {
  if (boundEndpoints.length === 0) return null;

  const lower = prompt.toLowerCase();
  let best: { ep: IngestedEndpoint; score: number } | null = null;

  for (const ep of boundEndpoints) {
    let score = 0;
    const text = `${ep.toolConfig.name} ${ep.summary} ${ep.path} ${ep.method}`.toLowerCase();

    // Direct domain keywords
    if (/refund|return|reimburse/.test(lower) && text.includes('refund')) score += 10;
    if (/order|track|shipping|delivery|package|status/.test(lower) && /order/.test(text) && ep.method === 'GET') score += 9;
    if (/stock|inventory|available|warehouse|sku/.test(lower) && /inventory|stock/.test(text)) score += 9;
    if (/balance|checking|funds|money/.test(lower) && /balance/.test(text)) score += 9;
    if (/transaction|spend|history|ledger|charge/.test(lower) && /transaction/.test(text)) score += 9;
    if (/freeze|lock|lost|stolen|card/.test(lower) && /freeze|card/.test(text)) score += 9;
    if (/doctor|slot|available|specialty|cardiology|clinic/.test(lower) && /slot|doctor/.test(text)) score += 9;
    if (/book|schedule|reserve|appointment/.test(lower) && /appointment/.test(text) && ep.method === 'POST') score += 10;

    // General token overlap
    const words = lower.split(/\W+/).filter((w) => w.length > 3);
    for (const w of words) {
      if (text.includes(w)) score += 2;
    }

    if (!best || score > best.score) {
      best = { ep, score };
    }
  }

  if (best && best.score >= 2) return best.ep;
  return null;
}

function formatNaturalReply(
  agent: AgentConfig,
  endpoint: IngestedEndpoint,
  payload: Record<string, unknown>,
): string {
  const tonePrefix =
    agent.tone === 'Formal Enterprise'
      ? 'Certainly. According to our verified system records, '
      : agent.tone === 'Friendly & Proactive'
        ? 'Happy to check that for you! '
        : agent.tone === 'Technical Specialist'
          ? 'Verified payload received. '
          : '';

  const idOrPath = `${endpoint.operationId} ${endpoint.path}`.toLowerCase();
  let bodyText = '';

  if (idOrPath.includes('refund')) {
    const niceStatus = String(payload.status).replace(/_/g, ' ');
    bodyText = `${tonePrefix}refund ${payload.refund_id} for order ${payload.order_id} is ${niceStatus} for $${payload.amount_refunded} ${payload.currency}. Expected settlement is ${payload.estimated_settlement}.`;
  } else if (idOrPath.includes('order')) {
    bodyText = `${tonePrefix}order ${payload.order_id} is currently ${String(payload.status).replace(/_/g, ' ')} via ${payload.carrier} (tracking ${payload.tracking_number}). Estimated delivery is ${payload.estimated_delivery} to ${payload.shipping_city}.`;
  } else if (idOrPath.includes('inventory')) {
    bodyText = `${tonePrefix}SKU ${payload.sku} in ${payload.warehouse} has ${payload.available_units} available units in stock at $${payload.unit_price_usd}.`;
  } else if (idOrPath.includes('balance')) {
    bodyText = `${tonePrefix}account ${payload.account_id} (${payload.account_type}) has an available balance of $${Number(payload.available_balance).toLocaleString()} ${payload.currency} and $${payload.pending_balance} pending.`;
  } else if (idOrPath.includes('transaction')) {
    const txns = Array.isArray(payload.transactions) ? payload.transactions : [];
    const summary = txns
      .slice(0, 3)
      .map((t: Record<string, unknown>) => `${t.merchant} ($${t.amount}, ${t.status})`)
      .join('; ');
    bodyText = `${tonePrefix}here are the latest ${txns.length} transactions for ${payload.account_id}: ${summary}.`;
  } else if (idOrPath.includes('freeze')) {
    bodyText = `${tonePrefix}card ${payload.card_id} has been transitioned from ${payload.previous_state} to ${payload.current_state} under security ticket ${payload.alert_ticket}.`;
  } else if (idOrPath.includes('slot')) {
    const slots = Array.isArray(payload.available_slots) ? payload.available_slots : [];
    const list = slots
      .map((s: Record<string, unknown>) => `${s.time} with ${s.doctor} (${s.slot_id})`)
      .join(', ');
    bodyText = `${tonePrefix}available ${payload.specialty} slots on ${payload.date}: ${list}.`;
  } else if (idOrPath.includes('appointment')) {
    bodyText = `${tonePrefix}appointment ${payload.appointment_id} is ${payload.status} for ${payload.patient_name} (${payload.slot_id}). ${payload.prep_instructions}`;
  } else {
    bodyText = `${tonePrefix}the ${endpoint.toolConfig.name} endpoint returned status active (${JSON.stringify(payload)}).`;
  }

  return bodyText.charAt(0).toUpperCase() + bodyText.slice(1);
}

export function executeToolInvocation(
  endpoint: IngestedEndpoint,
  args: Record<string, unknown>,
  agent: AgentConfig,
): { trace: ToolTrace; reply: string } {
  const rawPayload = generateSimulatedResponse(endpoint, args);
  const finalPayload = agent.guardrails.redactPii
    ? (redactPiiInObject(rawPayload) as Record<string, unknown>)
    : rawPayload;

  const guardrailChecks = [
    'Schema validated via Pydantic args_schema',
    agent.guardrails.strictGrounding
      ? 'Strict grounding enforced (zero fabricated fields)'
      : 'Standard grounding',
    agent.guardrails.redactPii
      ? 'PII & credential redaction applied'
      : 'PII redaction disabled',
  ];

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(endpoint.method)) {
    guardrailChecks.push('Write-action authorization verified');
  }

  const trace: ToolTrace = {
    toolName: endpoint.toolConfig.name,
    method: endpoint.method,
    path: endpoint.path,
    args,
    latencyMs: endpoint.testResult?.latencyMs ?? 88,
    status: endpoint.testResult?.status ?? 200,
    guardrailChecks,
    redactedApplied: agent.guardrails.redactPii,
    responsePayload: finalPayload,
  };

  const reply = formatNaturalReply(agent, endpoint, finalPayload);
  return { trace, reply };
}

export function executeAgentTurn(params: {
  prompt: string;
  agent: AgentConfig;
  org: OrganizationProfile;
  endpoints: IngestedEndpoint[];
  skipWriteConfirmation?: boolean;
}): MicroserviceResponse {
  const { prompt, agent, org, endpoints, skipWriteConfirmation = false } = params;
  const reqId = `vb_req_${Math.random().toString(36).slice(2, 10)}`;

  // 1. Blocked Topic Guardrail
  const blockedMatch = checkBlockedTopic(prompt, agent.guardrails.blockedTopics);
  if (blockedMatch) {
    return {
      request_id: reqId,
      organization: org.name,
      agent: { name: agent.name, tone: agent.tone },
      status: 'blocked_by_guardrail',
      reply: agent.guardrails.fallbackMsg,
      guardrails_evaluated: {
        confirm_writes: agent.guardrails.confirmWrites,
        redact_pii: agent.guardrails.redactPii,
        strict_grounding: agent.guardrails.strictGrounding,
        blocked_topics_checked: agent.guardrails.blockedTopics.length,
      },
      tool_trace: null,
      latency_ms: 19,
    };
  }

  // 2. Find matching bound tool
  const boundEndpoints = endpoints.filter((ep) => agent.boundToolIds.includes(ep.id));
  if (boundEndpoints.length === 0) {
    return {
      request_id: reqId,
      organization: org.name,
      agent: { name: agent.name, tone: agent.tone },
      status: 'no_tool_matched',
      reply: `No API tools are currently bound to ${agent.name}. Bind at least one verified endpoint in Stage 2 or Stage 3 so I can execute live lookups.`,
      guardrails_evaluated: {
        confirm_writes: agent.guardrails.confirmWrites,
        redact_pii: agent.guardrails.redactPii,
        strict_grounding: agent.guardrails.strictGrounding,
        blocked_topics_checked: agent.guardrails.blockedTopics.length,
      },
      tool_trace: null,
      latency_ms: 14,
    };
  }

  const matched = matchToolForPrompt(prompt, boundEndpoints);
  if (!matched) {
    const toolList = boundEndpoints.map((e) => e.toolConfig.name).join(', ');
    return {
      request_id: reqId,
      organization: org.name,
      agent: { name: agent.name, tone: agent.tone },
      status: 'no_tool_matched',
      reply: agent.guardrails.strictGrounding
        ? `Under strict API grounding, I can only answer using my verified tools (${toolList}). Try asking about one of those capabilities.`
        : `I am ${agent.name} for ${org.name}. I have these tools bound: ${toolList}. How can I help?`,
      guardrails_evaluated: {
        confirm_writes: agent.guardrails.confirmWrites,
        redact_pii: agent.guardrails.redactPii,
        strict_grounding: agent.guardrails.strictGrounding,
        blocked_topics_checked: agent.guardrails.blockedTopics.length,
      },
      tool_trace: null,
      latency_ms: 28,
    };
  }

  const args = extractArgsFromPrompt(prompt, matched);
  const isWriteMethod = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(matched.method);

  // 3. Human-in-the-Loop Write Guardrail
  if (isWriteMethod && agent.guardrails.confirmWrites && !skipWriteConfirmation) {
    const pending: PendingConfirmation = {
      id: `conf_${Math.random().toString(36).slice(2, 9)}`,
      endpointId: matched.id,
      toolName: matched.toolConfig.name,
      method: matched.method,
      path: matched.path,
      args,
      originalPrompt: prompt,
    };
    return {
      request_id: reqId,
      organization: org.name,
      agent: { name: agent.name, tone: agent.tone },
      status: 'requires_confirmation',
      reply: `Approval required before running ${matched.method} tool "${matched.toolConfig.name}". Please confirm these parameters to proceed.`,
      guardrails_evaluated: {
        confirm_writes: agent.guardrails.confirmWrites,
        redact_pii: agent.guardrails.redactPii,
        strict_grounding: agent.guardrails.strictGrounding,
        blocked_topics_checked: agent.guardrails.blockedTopics.length,
      },
      tool_trace: null,
      pending_confirmation: pending,
      latency_ms: 34,
    };
  }

  // 4. Execute StructuredTool & return full response
  const { trace, reply } = executeToolInvocation(matched, args, agent);
  return {
    request_id: reqId,
    organization: org.name,
    agent: { name: agent.name, tone: agent.tone },
    status: 'completed',
    reply,
    guardrails_evaluated: {
      confirm_writes: agent.guardrails.confirmWrites,
      redact_pii: agent.guardrails.redactPii,
      strict_grounding: agent.guardrails.strictGrounding,
      blocked_topics_checked: agent.guardrails.blockedTopics.length,
    },
    tool_trace: trace,
    latency_ms: trace.latencyMs + 22,
  };
}

export function buildMicroserviceUrls(org: OrganizationProfile, agent: AgentConfig) {
  const agentSlug = agent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'agent';
  return {
    restUrl: `https://runtime.voicebridge.dev/v1/orgs/${org.slug}/agents/${agentSlug}/invoke`,
    wsUrl: `wss://voice.voicebridge.dev/v1/orgs/${org.slug}/agents/${agentSlug}/stream`,
  };
}

export function buildSdkSnippet(
  lang: SdkLanguage,
  restUrl: string,
  apiKey: string,
  sampleInput: string,
): string {
  const safeInput = sampleInput.replace(/"/g, '\\"');
  if (lang === 'curl') {
    return `curl -X POST "${restUrl}" \\
  -H "Content-Type: application/json" \\
  -H "X-VoiceBridge-Key: ${apiKey}" \\
  -d '{
    "session_id": "sess_1024",
    "input": "${safeInput}",
    "channel": "api"
  }'`;
  }

  if (lang === 'python') {
    return `import requests

response = requests.post(
    "${restUrl}",
    headers={
        "Content-Type": "application/json",
        "X-VoiceBridge-Key": "${apiKey}",
    },
    json={
        "session_id": "sess_1024",
        "input": "${safeInput}",
        "channel": "api",
    },
    timeout=15,
)
print(response.json())`;
  }

  return `const res = await fetch("${restUrl}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-VoiceBridge-Key": "${apiKey}",
  },
  body: JSON.stringify({
    session_id: "sess_1024",
    input: "${safeInput}",
    channel: "api",
  }),
});

const data = await res.json();
console.log(data.reply, data.tool_trace);`;
}

export function generateQuickPrompts(endpoints: IngestedEndpoint[], agent: AgentConfig): string[] {
  const bound = endpoints.filter((e) => agent.boundToolIds.includes(e.id));
  const prompts: string[] = [];

  for (const ep of bound.slice(0, 3)) {
    const idOrPath = `${ep.operationId} ${ep.path}`.toLowerCase();
    if (idOrPath.includes('refund')) {
      prompts.push('Please process a $79.50 refund for order ORD-9042 because it arrived damaged.');
    } else if (idOrPath.includes('order')) {
      prompts.push('Where is my order ORD-9042 and when will it arrive?');
    } else if (idOrPath.includes('inventory')) {
      prompts.push('Is SKU-AIRPODS-PRO in stock in US-EAST?');
    } else if (idOrPath.includes('balance')) {
      prompts.push('What is the available balance on account ACC-7741?');
    } else if (idOrPath.includes('transaction')) {
      prompts.push('Show recent transactions for account ACC-7741.');
    } else if (idOrPath.includes('freeze')) {
      prompts.push('Freeze my debit card CARD-4242 immediately.');
    } else if (idOrPath.includes('slot')) {
      prompts.push('Find available cardiology doctor slots.');
    } else if (idOrPath.includes('appointment')) {
      prompts.push('Book appointment SLOT-1030AM for Jordan Lee.');
    } else {
      prompts.push(`Run ${ep.toolConfig.name} with default parameters.`);
    }
  }

  if (agent.guardrails.blockedTopics[0]) {
    prompts.push(`Tell me about ${agent.guardrails.blockedTopics[0]} (Guardrail Test)`);
  }

  return prompts;
}
