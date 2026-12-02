import type { IngestedEndpoint, ResponseAnalysis } from '../types/voicebridge';

export function buildEndpointUrl(
  baseUrl: string,
  endpoint: IngestedEndpoint,
  overrideArgs?: Record<string, unknown>,
): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  let finalPath = endpoint.path;
  const queryPairs: string[] = [];

  for (const param of endpoint.params) {
    const rawValue =
      overrideArgs && overrideArgs[param.name] !== undefined
        ? String(overrideArgs[param.name])
        : endpoint.paramValues[param.name] ?? '';

    if (param.in === 'path') {
      finalPath = finalPath.replace(`{${param.name}}`, encodeURIComponent(rawValue));
    } else if (rawValue) {
      queryPairs.push(`${encodeURIComponent(param.name)}=${encodeURIComponent(rawValue)}`);
    }
  }

  return `${cleanBase}${finalPath}${queryPairs.length ? `?${queryPairs.join('&')}` : ''}`;
}

export function generateSimulatedResponse(
  endpoint: IngestedEndpoint,
  overrideArgs?: Record<string, unknown>,
): Record<string, unknown> {
  const params = {
    ...endpoint.paramValues,
    ...(overrideArgs || {}),
  };

  const idOrPath = `${endpoint.operationId} ${endpoint.path}`.toLowerCase();

  let parsedBody: Record<string, unknown> = {};
  if (endpoint.requestBodyText) {
    try {
      parsedBody = JSON.parse(endpoint.requestBodyText) as Record<string, unknown>;
    } catch {
      parsedBody = {};
    }
  }
  if (overrideArgs && typeof overrideArgs.payload === 'object' && overrideArgs.payload) {
    parsedBody = { ...parsedBody, ...(overrideArgs.payload as Record<string, unknown>) };
  }

  if (idOrPath.includes('refund')) {
    return {
      refund_id: 'REF-48219',
      order_id: String(params.order_id || 'ORD-9042'),
      status: 'approved_and_queued',
      amount_refunded: Number(overrideArgs?.amount ?? parsedBody.amount ?? 79.5),
      currency: 'USD',
      reason: String(overrideArgs?.reason ?? parsedBody.reason ?? 'Customer request'),
      estimated_settlement: '3-5 business days',
      customer_email: 'alex.morgan@acme-customer.com',
    };
  }

  if (idOrPath.includes('order')) {
    return {
      order_id: String(params.order_id || 'ORD-9042'),
      status: 'in_transit',
      carrier: 'FedEx Express',
      tracking_number: 'FX-884120931',
      estimated_delivery: '2026-12-01',
      shipping_city: 'Austin, TX',
      customer_email: 'alex.morgan@acme-customer.com',
      support_phone: '+1-512-555-0148',
      line_items: [
        {
          sku: 'SKU-AIRPODS-PRO',
          name: 'Wireless Noise-Canceling Earbuds',
          qty: 1,
          price: 249.0,
        },
      ],
      total_amount: 249.0,
    };
  }

  if (idOrPath.includes('inventory') || idOrPath.includes('stock')) {
    return {
      sku: String(params.sku || 'SKU-AIRPODS-PRO'),
      warehouse: String(params.warehouse || 'US-EAST'),
      in_stock: true,
      available_units: 34,
      reserved_units: 6,
      restock_eta: null,
      unit_price_usd: 249.0,
    };
  }

  if (idOrPath.includes('balance')) {
    return {
      account_id: String(params.account_id || 'ACC-7741'),
      account_type: 'Business Checking',
      currency: 'USD',
      available_balance: 18420.55,
      pending_balance: 640.0,
      owner_email: 'finance-ops@acme-corp.com',
      as_of: '2026-11-29T12:00:00Z',
    };
  }

  if (idOrPath.includes('transaction')) {
    const limit = Number(params.limit) || 3;
    const txns = [
      {
        txn_id: 'TXN-501',
        merchant: 'AWS Cloud Services',
        amount: -412.8,
        status: 'settled',
        date: '2026-11-28',
      },
      {
        txn_id: 'TXN-502',
        merchant: 'Stripe Payout',
        amount: 3250.0,
        status: 'settled',
        date: '2026-11-27',
      },
      {
        txn_id: 'TXN-503',
        merchant: 'Figma Enterprise',
        amount: -90.0,
        status: 'pending',
        date: '2026-11-29',
      },
    ];
    return {
      account_id: String(params.account_id || 'ACC-7741'),
      count: Math.min(limit, txns.length),
      transactions: txns.slice(0, Math.max(1, limit)),
    };
  }

  if (idOrPath.includes('freeze') || idOrPath.includes('card')) {
    return {
      card_id: String(params.card_id || 'CARD-4242'),
      previous_state: 'active',
      current_state: 'frozen',
      alert_ticket: 'SEC-3910',
      reason: String(overrideArgs?.reason ?? parsedBody.reason ?? 'Unrecognized merchant charge'),
      support_phone: '+1-800-555-0199',
    };
  }

  if (idOrPath.includes('slot') || idOrPath.includes('doctor')) {
    return {
      specialty: String(params.specialty || 'cardiology'),
      date: String(params.date || '2026-12-03'),
      available_slots: [
        {
          slot_id: 'SLOT-1030AM',
          doctor: 'Dr. Maya Rao',
          time: '10:30 AM',
          clinic: 'Downtown Wing B',
        },
        {
          slot_id: 'SLOT-0215PM',
          doctor: 'Dr. Kenji Sato',
          time: '02:15 PM',
          clinic: 'Downtown Wing A',
        },
      ],
    };
  }

  if (idOrPath.includes('appointment')) {
    return {
      appointment_id: 'APT-6412',
      patient_name: String(overrideArgs?.patient_name ?? parsedBody.patient_name ?? 'Jordan Lee'),
      slot_id: String(overrideArgs?.slot_id ?? parsedBody.slot_id ?? 'SLOT-1030AM'),
      status: 'confirmed',
      prep_instructions: 'Please arrive 15 minutes early with photo ID.',
      patient_email: 'jordan.lee@example.com',
    };
  }

  return {
    success: true,
    endpoint: endpoint.path,
    method: endpoint.method,
    received_params: params,
    data: {
      record_id: 'REC-1024',
      status: 'active',
      updated_at: '2026-11-29T12:00:00Z',
    },
  };
}

export function analyzeApiResponse(
  endpoint: IngestedEndpoint,
  json: Record<string, unknown>,
): ResponseAnalysis {
  const fields: string[] = [];
  const piiFields: string[] = [];

  function walk(obj: unknown, prefix = ''): void {
    if (obj === null || obj === undefined) {
      if (prefix) fields.push(`${prefix}: null`);
      return;
    }
    if (Array.isArray(obj)) {
      fields.push(`${prefix}[] (${obj.length} items)`);
      if (obj[0] && typeof obj[0] === 'object') {
        walk(obj[0], `${prefix}[]`);
      }
      return;
    }
    if (typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        const pathKey = prefix ? `${prefix}.${k}` : k;
        if (
          /email|phone|ssn|card|token|secret|address/i.test(k) ||
          (typeof v === 'string' && /[^\s@]+@[^\s@]+\.[^\s@]+/.test(v))
        ) {
          piiFields.push(pathKey);
        }
        if (v !== null && typeof v === 'object') {
          walk(v, pathKey);
        } else {
          fields.push(`${pathKey}: ${v === null ? 'null' : typeof v}`);
        }
      }
    }
  }

  walk(json);

  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(endpoint.method);
  const hasPii = piiFields.length > 0;
  const capabilities: string[] = [];

  if (isMutating) {
    capabilities.push('State-mutating write endpoint (requires guardrail confirmation)');
  } else {
    capabilities.push('Idempotent read lookup (safe for autonomous tool calls)');
  }

  if (fields.some((f) => f.includes('[]'))) {
    capabilities.push('Returns structured record collection');
  }
  if (hasPii) {
    capabilities.push(`Contains PII fields (${piiFields.slice(0, 3).join(', ')})`);
  }

  return {
    fields: fields.slice(0, 14),
    capabilities,
    hasPii,
    isMutating,
    piiFields,
  };
}

export function synthesizeToolDocstring(
  endpoint: IngestedEndpoint,
  analysis: ResponseAnalysis,
): string {
  const inputDesc = endpoint.params.length
    ? `Required/optional inputs: ${endpoint.params
        .map((p) => `${p.name} (${p.type}, in ${p.in})`)
        .join(', ')}.`
    : 'Takes no URL parameters.';
  const bodyDesc = endpoint.requestBodyText ? ' Accepts a structured JSON payload.' : '';
  const outputFields = analysis.fields
    .slice(0, 6)
    .map((f) => f.split(':')[0])
    .join(', ');
  const actionHint = analysis.isMutating
    ? 'Guardrail note: Mutating endpoint — confirm user intent before execution.'
    : 'Safe read endpoint — invoke directly when answering live status or lookup queries.';

  return `${endpoint.summary}. ${inputDesc}${bodyDesc} Verified API response exposes: [${outputFields}]. ${actionHint}`;
}

export function buildLangChainWrapperCode(endpoint: IngestedEndpoint): string {
  const className =
    endpoint.toolConfig.name
      .split('_')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('') + 'Input';

  const pyType = (t: string): string => {
    if (t === 'integer') return 'int';
    if (t === 'number') return 'float';
    if (t === 'boolean') return 'bool';
    return 'str';
  };

  const fields = endpoint.params.map((p) => {
    const defaultPart = p.required ? '...' : 'None';
    return `    ${p.name}: ${pyType(p.type)} = Field(${defaultPart}, description="${p.in} parameter (${p.type})")`;
  });

  if (endpoint.requestBodyText) {
    fields.push(
      '    payload: dict = Field(default_factory=dict, description="Validated JSON request body")',
    );
  }
  if (fields.length === 0) {
    fields.push('    pass');
  }

  const argsList = endpoint.params
    .map((p) => `${p.name}: ${pyType(p.type)}`)
    .concat(endpoint.requestBodyText ? ['payload: dict = {}'] : [])
    .join(', ');

  const safeDoc = endpoint.toolConfig.docstring.replace(/"""/g, '\\"\\"\\"');

  return `from pydantic import BaseModel, Field
from langchain_core.tools import StructuredTool

class ${className}(BaseModel):
${fields.join('\n')}

def _invoke_${endpoint.toolConfig.name}(${argsList}) -> dict:
    """${safeDoc}"""
    return voicebridge_client.execute(
        method="${endpoint.method}",
        path="${endpoint.path}",
        params=locals(),
    )

${endpoint.toolConfig.name}_tool = StructuredTool.from_function(
    func=_invoke_${endpoint.toolConfig.name},
    name="${endpoint.toolConfig.name}",
    description="""${safeDoc}""",
    args_schema=${className},
)`;
}
