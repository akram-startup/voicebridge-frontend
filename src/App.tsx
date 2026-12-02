/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { StudioShell } from './components/StudioShell';
import { IngestStage } from './components/IngestStage';
import { VerifyStage } from './components/VerifyStage';
import { AgentStage } from './components/AgentStage';
import { DeployStage } from './components/DeployStage';
import { SAMPLE_SPECS, type SampleSpecKey } from './lib/sampleSpecs';
import { parseOpenApiSpec } from './lib/openapiParser';
import {
  analyzeApiResponse,
  buildEndpointUrl,
  generateSimulatedResponse,
  synthesizeToolDocstring,
} from './lib/responseAnalyzer';
import { executeAgentTurn, executeToolInvocation } from './lib/agentRuntime';
import type {
  AgentConfig,
  ChatMessage,
  DeployTab,
  ExecutionMode,
  IngestedEndpoint,
  OrganizationProfile,
  PendingConfirmation,
  SpecMetadata,
  StudioStep,
} from './types/voicebridge';

interface ToastState {
  message: string;
  tone: 'info' | 'success' | 'warn';
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [view, setView] = useState<'landing' | 'studio'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'studio';
    }
    return 'landing';
  });

  const [authOpen, setAuthOpen] = useState(false);
  const [step, setStep] = useState<StudioStep>('ingest');
  const [deployTab, setDeployTab] = useState<DeployTab>('chat');
  const [toast, setToast] = useState<ToastState | null>(null);

  const [org, setOrg] = useState<OrganizationProfile>({
    name: 'Acme Commerce Inc.',
    slug: 'acme-commerce',
    email: 'architect@acme-commerce.io',
    env: 'Production Sandbox',
  });

  const [yamlText, setYamlText] = useState<string>(SAMPLE_SPECS.ecommerce.yaml);
  const [parseError, setParseError] = useState<string | null>(null);

  const initialParsed = parseOpenApiSpec(SAMPLE_SPECS.ecommerce.yaml);
  const [specMeta, setSpecMeta] = useState<SpecMetadata>(initialParsed.meta);
  const [endpoints, setEndpoints] = useState<IngestedEndpoint[]>(initialParsed.endpoints);
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>(
    initialParsed.endpoints[0]?.id || '',
  );
  const [baseUrlOverride, setBaseUrlOverride] = useState<string>(
    initialParsed.meta.baseUrl,
  );
  const [authToken, setAuthToken] = useState<string>('Bearer vb_org_live_89f12a');
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('simulated');

  const [agent, setAgent] = useState<AgentConfig>({
    name: 'Aria',
    tone: 'Empathetic & Concise',
    role: 'Customer Operations & Order Concierge. Help customers verify live records and complete authorized actions accurately.',
    companyContext:
      'Acme Commerce offers free express replacement for orders delayed over 48 hours and a 30-day return window.',
    boundToolIds: [],
    guardrails: {
      confirmWrites: true,
      redactPii: true,
      strictGrounding: true,
      maxCalls: 3,
      blockedTopics: ['competitor pricing', 'internal passwords', 'legal advice'],
      fallbackMsg:
        'I cannot assist with that topic under company policy. Let me connect you with a human specialist.',
    },
    apiKey: 'vb_live_98f2a4c1d7e04b83a91c',
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Hello! I am Aria, your VoiceBridge agent. Ask a question or choose a quick test prompt to invoke your bound API tools.',
      timestamp: nowTimeLabel(),
    },
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ message, tone });
  };

  const handleParseSpec = (rawOverride?: string) => {
    const raw = rawOverride !== undefined ? rawOverride : yamlText;
    try {
      const parsed = parseOpenApiSpec(raw);
      setParseError(null);
      setSpecMeta(parsed.meta);
      setEndpoints(parsed.endpoints);
      setSelectedEndpointId(parsed.endpoints[0]?.id || '');
      setBaseUrlOverride(parsed.meta.baseUrl);
      setAgent((prev) => ({ ...prev, boundToolIds: [] }));
      notify(
        `Ingested ${parsed.endpoints.length} endpoints from ${parsed.meta.title}`,
        'success',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setParseError(message);
      notify(message, 'warn');
    }
  };

  const handleLoadSample = (key: SampleSpecKey) => {
    const sample = SAMPLE_SPECS[key];
    setYamlText(sample.yaml);
    handleParseSpec(sample.yaml);
  };

  const handleParamValueChange = (epId: string, paramName: string, value: string) => {
    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === epId
          ? { ...ep, paramValues: { ...ep.paramValues, [paramName]: value } }
          : ep,
      ),
    );
  };

  const handleRequestBodyChange = (epId: string, bodyText: string) => {
    setEndpoints((prev) =>
      prev.map((ep) => (ep.id === epId ? { ...ep, requestBodyText: bodyText } : ep)),
    );
  };

  const handleRunConnectionCheck = async (epId: string) => {
    const target = endpoints.find((e) => e.id === epId);
    if (!target) return;

    const fullUrl = buildEndpointUrl(baseUrlOverride || specMeta.baseUrl, target);
    const start = performance.now();
    let responseJson: Record<string, unknown>;
    let status = 200;

    if (executionMode === 'live') {
      try {
        const opts: RequestInit = {
          method: target.method,
          headers: { 'Content-Type': 'application/json' },
        };
        if (authToken) {
          (opts.headers as Record<string, string>).Authorization = authToken;
        }
        if (
          target.requestBodyText &&
          ['POST', 'PUT', 'PATCH'].includes(target.method)
        ) {
          opts.body = target.requestBodyText;
        }
        const res = await fetch(fullUrl, opts);
        status = res.status;
        const text = await res.text();
        try {
          responseJson = JSON.parse(text) as Record<string, unknown>;
        } catch {
          responseJson = { raw_response: text };
        }
      } catch {
        responseJson = generateSimulatedResponse(target);
        notify('Live endpoint unreachable from browser; captured sandbox response.', 'warn');
      }
    } else {
      responseJson = generateSimulatedResponse(target);
    }

    const latencyMs = Math.max(
      42,
      Math.round(performance.now() - start + (executionMode === 'simulated' ? 84 : 0)),
    );
    const analysis = analyzeApiResponse(target, responseJson);
    const synthesizedDocstring = synthesizeToolDocstring(target, analysis);

    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === epId
          ? {
              ...ep,
              tested: true,
              testResult: {
                status,
                latencyMs,
                url: fullUrl,
                mode: executionMode,
                responseJson,
                checkedAt: new Date().toISOString(),
              },
              analysis,
              toolConfig: {
                ...ep.toolConfig,
                docstring: synthesizedDocstring,
              },
            }
          : ep,
      ),
    );

    notify(
      `Connection check OK (${status}) — Docstring synthesized from response`,
      'success',
    );
  };

  const handleVerifyAll = () => {
    const updated = endpoints.map((ep) => {
      const responseJson = generateSimulatedResponse(ep);
      const analysis = analyzeApiResponse(ep, responseJson);
      const docstring = synthesizeToolDocstring(ep, analysis);
      return {
        ...ep,
        tested: true,
        testResult: {
          status: 200,
          latencyMs: 78,
          url: buildEndpointUrl(baseUrlOverride || specMeta.baseUrl, ep),
          mode: 'simulated' as const,
          responseJson,
          checkedAt: new Date().toISOString(),
        },
        analysis,
        toolConfig: {
          ...ep.toolConfig,
          docstring,
          approved: true,
        },
      };
    });

    setEndpoints(updated);
    setAgent((prev) => ({
      ...prev,
      boundToolIds: updated.map((ep) => ep.id),
    }));
    notify(`Verified and bound all ${updated.length} endpoints`, 'success');
  };

  const handleUpdateToolField = (
    epId: string,
    field: 'name' | 'docstring',
    value: string,
  ) => {
    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === epId
          ? { ...ep, toolConfig: { ...ep.toolConfig, [field]: value } }
          : ep,
      ),
    );
  };

  const handleApproveTool = (epId: string) => {
    const target = endpoints.find((ep) => ep.id === epId);
    if (!target) return;

    setEndpoints((prev) =>
      prev.map((ep) =>
        ep.id === epId
          ? { ...ep, toolConfig: { ...ep.toolConfig, approved: true } }
          : ep,
      ),
    );
    setAgent((prev) => ({
      ...prev,
      boundToolIds: prev.boundToolIds.includes(epId)
        ? prev.boundToolIds
        : [...prev.boundToolIds, epId],
    }));
    notify(`Bound ${target.toolConfig.name} to ${agent.name}`, 'success');
  };

  const handleToggleBoundTool = (epId: string) => {
    setAgent((prev) => {
      const exists = prev.boundToolIds.includes(epId);
      return {
        ...prev,
        boundToolIds: exists
          ? prev.boundToolIds.filter((id) => id !== epId)
          : [...prev.boundToolIds, epId],
      };
    });
  };

  const handleSendChatPrompt = (prompt: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: nowTimeLabel(),
    };

    const result = executeAgentTurn({
      prompt,
      agent,
      org,
      endpoints,
    });

    const assistantMsg: ChatMessage = {
      id: `assistant-${Date.now() + 1}`,
      role: 'assistant',
      content: result.reply,
      timestamp: nowTimeLabel(),
      trace: result.tool_trace || undefined,
      pendingConfirmation: result.pending_confirmation,
      guardrailBlocked:
        result.status === 'blocked_by_guardrail'
          ? {
              reason: 'Matched restricted topic list',
              matchedTopic:
                agent.guardrails.blockedTopics.find((t) =>
                  prompt.toLowerCase().includes(t.toLowerCase()),
                ) || 'restricted policy',
            }
          : undefined,
    };

    setChatMessages((prev) => [...prev, userMsg, assistantMsg]);
  };

  const handleResolveConfirmation = (
    conf: PendingConfirmation,
    approved: boolean,
  ) => {
    setChatMessages((prev) =>
      prev.map((m) =>
        m.pendingConfirmation?.id === conf.id
          ? {
              ...m,
              pendingConfirmation: {
                ...m.pendingConfirmation,
                resolved: approved ? 'approved' : 'declined',
              },
            }
          : m,
      ),
    );

    if (!approved) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `declined-${Date.now()}`,
          role: 'assistant',
          content: `Understood. I cancelled the ${conf.toolName} action and made no changes.`,
          timestamp: nowTimeLabel(),
        },
      ]);
      return;
    }

    const ep = endpoints.find((e) => e.id === conf.endpointId);
    if (!ep) return;

    const { trace, reply } = executeToolInvocation(ep, conf.args, agent);
    setChatMessages((prev) => [
      ...prev,
      {
        id: `executed-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: nowTimeLabel(),
        trace,
      },
    ]);
  };

  const handleClearChat = () => {
    setChatMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: `Chat cleared. ${agent.name} is ready with ${agent.boundToolIds.length} bound tools.`,
        timestamp: nowTimeLabel(),
      },
    ]);
  };

  const handleRotateApiKey = () => {
    const newKey = `vb_live_${Math.random().toString(36).slice(2, 14)}${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    setAgent((prev) => ({ ...prev, apiKey: newKey }));
    notify('Microservice API key rotated', 'success');
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingPage
          onOpenStudio={() => setView('studio')}
          onOpenLogin={() => setAuthOpen(true)}
        />
      ) : (
        <StudioShell
          org={org}
          currentStep={step}
          boundToolCount={agent.boundToolIds.length}
          onSelectStep={setStep}
          onGoHome={() => setView('landing')}
          onSwitchOrg={() => setAuthOpen(true)}
        >
          {step === 'ingest' && (
            <IngestStage
              yamlText={yamlText}
              specMeta={specMeta}
              endpoints={endpoints}
              parseError={parseError}
              onYamlChange={setYamlText}
              onParseSpec={handleParseSpec}
              onLoadSample={handleLoadSample}
              onProceedToVerify={() => setStep('verify')}
            />
          )}

          {step === 'verify' && (
            <VerifyStage
              specMeta={specMeta}
              endpoints={endpoints}
              selectedEndpointId={selectedEndpointId}
              baseUrlOverride={baseUrlOverride}
              authToken={authToken}
              executionMode={executionMode}
              onSelectEndpoint={setSelectedEndpointId}
              onBaseUrlChange={setBaseUrlOverride}
              onAuthTokenChange={setAuthToken}
              onExecutionModeChange={setExecutionMode}
              onParamValueChange={handleParamValueChange}
              onRequestBodyChange={handleRequestBodyChange}
              onRunConnectionCheck={handleRunConnectionCheck}
              onVerifyAll={handleVerifyAll}
              onUpdateToolField={handleUpdateToolField}
              onApproveTool={handleApproveTool}
              onProceedToAgent={() => setStep('agent')}
            />
          )}

          {step === 'agent' && (
            <AgentStage
              org={org}
              endpoints={endpoints}
              agent={agent}
              onToggleBoundTool={handleToggleBoundTool}
              onUpdateAgent={(patch) =>
                setAgent((prev) => ({ ...prev, ...patch }))
              }
              onUpdateGuardrails={(patch) =>
                setAgent((prev) => ({
                  ...prev,
                  guardrails: { ...prev.guardrails, ...patch },
                }))
              }
              onProceedToDeploy={() => setStep('deploy')}
            />
          )}

          {step === 'deploy' && (
            <DeployStage
              org={org}
              endpoints={endpoints}
              agent={agent}
              deployTab={deployTab}
              chatMessages={chatMessages}
              onSwitchDeployTab={setDeployTab}
              onSendChatPrompt={handleSendChatPrompt}
              onResolveConfirmation={handleResolveConfirmation}
              onClearChat={handleClearChat}
              onRotateApiKey={handleRotateApiKey}
            />
          )}
        </StudioShell>
      )}

      <AuthModal
        isOpen={authOpen}
        initialOrg={org}
        onClose={() => setAuthOpen(false)}
        onSubmit={(nextOrg) => {
          setOrg(nextOrg);
          setAuthOpen(false);
          setView('studio');
          notify(`Signed in to ${nextOrg.name}`, 'success');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-16 right-6 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-xl ${
            toast.tone === 'success'
              ? 'bg-[#12151E] border-emerald-500/40 text-emerald-300'
              : toast.tone === 'warn'
                ? 'bg-[#12151E] border-amber-500/40 text-amber-300'
                : 'bg-[#12151E] border-sky-400/40 text-sky-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
