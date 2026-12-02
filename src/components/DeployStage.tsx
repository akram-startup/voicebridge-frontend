import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Volume2,
} from 'lucide-react';
import type {
  AgentConfig,
  ChatMessage,
  DeployTab,
  IngestedEndpoint,
  MicroserviceResponse,
  OrganizationProfile,
  PendingConfirmation,
  SdkLanguage,
} from '@voicebridge/shared-types';
import {
  buildMicroserviceUrls,
  buildSdkSnippet,
  executeAgentTurn,
  generateQuickPrompts,
} from '../lib/agentRuntime';
import { methodBadgeClass } from './IngestStage';

interface DeployStageProps {
  org: OrganizationProfile;
  endpoints: IngestedEndpoint[];
  agent: AgentConfig;
  deployTab: DeployTab;
  chatMessages: ChatMessage[];
  onSwitchDeployTab: (tab: DeployTab) => void;
  onSendChatPrompt: (prompt: string) => void;
  onResolveConfirmation: (conf: PendingConfirmation, approved: boolean) => void;
  onClearChat: () => void;
  onRotateApiKey: () => void;
}

export const DeployStage: React.FC<DeployStageProps> = ({
  org,
  endpoints,
  agent,
  deployTab,
  chatMessages,
  onSwitchDeployTab,
  onSendChatPrompt,
  onResolveConfirmation,
  onClearChat,
  onRotateApiKey,
}) => {
  const [inputText, setInputText] = useState('');
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [sdkLang, setSdkLang] = useState<SdkLanguage>('curl');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [msPayloadText, setMsPayloadText] = useState('');
  const [msResponse, setMsResponse] = useState<MicroserviceResponse | null>(null);
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const boundEndpoints = useMemo(
    () => endpoints.filter((ep) => agent.boundToolIds.includes(ep.id)),
    [endpoints, agent.boundToolIds],
  );

  const quickPrompts = useMemo(
    () => generateQuickPrompts(endpoints, agent),
    [endpoints, agent],
  );

  const { restUrl, wsUrl } = useMemo(
    () => buildMicroserviceUrls(org, agent),
    [org, agent],
  );

  useEffect(() => {
    const defaultPrompt =
      quickPrompts[0] || 'Check status of order ORD-9042';
    setMsPayloadText(
      JSON.stringify(
        {
          session_id: 'sess_1024',
          input: defaultPrompt,
          channel: 'api',
        },
        null,
        2,
      ),
    );
  }, [quickPrompts]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    const last = chatMessages[chatMessages.length - 1];
    if (
      ttsEnabled &&
      last &&
      last.role === 'assistant' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(last.content);
      window.speechSynthesis.speak(utterance);
    }
  }, [chatMessages, ttsEnabled]);

  const sdkSnippet = useMemo(() => {
    let sampleInput = quickPrompts[0] || 'Check status of order ORD-9042';
    try {
      const parsed = JSON.parse(msPayloadText) as { input?: string };
      if (parsed.input) sampleInput = parsed.input;
    } catch {
      // Keep fallback
    }
    return buildSdkSnippet(sdkLang, restUrl, agent.apiKey, sampleInput);
  }, [sdkLang, restUrl, agent.apiKey, msPayloadText, quickPrompts]);

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 1600);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputText.trim();
    if (!clean) return;
    setInputText('');
    onSendChatPrompt(clean);
  };

  const handleToggleMic = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      const fallback = quickPrompts[0] || 'Where is my order ORD-9042?';
      setInputText(fallback);
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        onSendChatPrompt(transcript);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleRunMicroservice = () => {
    let promptText = quickPrompts[0] || 'Check status of order ORD-9042';
    try {
      const parsed = JSON.parse(msPayloadText) as { input?: string };
      if (parsed.input) promptText = String(parsed.input);
    } catch {
      // Fall back to raw text if user entered plain string
      if (msPayloadText.trim()) promptText = msPayloadText.trim();
    }
    const result = executeAgentTurn({
      prompt: promptText,
      agent,
      org,
      endpoints,
    });
    setMsResponse(result);
  };

  return (
    <section aria-labelledby="deploy-heading" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 id="deploy-heading" className="font-display text-xl sm:text-2xl font-bold text-white">
            04. Live Agent Playground &amp; Microservice Endpoint
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Converse with your guardrailed agent using text or voice, or invoke it programmatically via its REST and WebSocket microservice endpoints.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Deployment mode"
          className="inline-flex rounded-lg bg-[#12151E] p-1 border border-white/10 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={deployTab === 'chat'}
            onClick={() => onSwitchDeployTab('chat')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              deployTab === 'chat'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Chat &amp; Voice UI
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={deployTab === 'microservice'}
            onClick={() => onSwitchDeployTab('microservice')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              deployTab === 'microservice'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Microservice API
          </button>
        </div>
      </div>

      {deployTab === 'chat' ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left: Agent Manifest & Quick Prompts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl bg-[#12151E] border border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {agent.name}
                  </h2>
                  <p className="text-xs text-slate-400">{agent.tone}</p>
                </div>
                <span className="text-xs font-medium text-emerald-400">Active</span>
              </div>

              <div className="pt-3 border-t border-white/10">
                <h3 className="text-[11px] font-semibold text-slate-400 mb-2">
                  Bound Tools ({boundEndpoints.length})
                </h3>
                {boundEndpoints.length === 0 ? (
                  <p className="text-xs text-amber-300">
                    No tools bound yet. Approve tools in Stage 02 or bind them in Stage 03.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {boundEndpoints.map((ep) => (
                      <li
                        key={ep.id}
                        className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded bg-[#0B0D12] border border-white/5"
                      >
                        <span className="font-mono text-slate-200 truncate">
                          {ep.toolConfig.name}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${methodBadgeClass(
                            ep.method,
                          )}`}
                        >
                          {ep.method}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-3 border-t border-white/10">
                <h3 className="text-[11px] font-semibold text-slate-400 mb-2">
                  Enforced Guardrails
                </h3>
                <ul className="text-xs text-slate-300 space-y-1">
                  <li>
                    · Write approval:{' '}
                    <span className="text-white font-medium">
                      {agent.guardrails.confirmWrites ? 'Required' : 'Bypassed'}
                    </span>
                  </li>
                  <li>
                    · PII redaction:{' '}
                    <span className="text-white font-medium">
                      {agent.guardrails.redactPii ? 'Enabled' : 'Disabled'}
                    </span>
                  </li>
                  <li>
                    · Strict grounding:{' '}
                    <span className="text-white font-medium">
                      {agent.guardrails.strictGrounding ? 'Enabled' : 'Disabled'}
                    </span>
                  </li>
                  <li>
                    · Blocked topics:{' '}
                    <span className="text-white font-medium tabular-nums">
                      {agent.guardrails.blockedTopics.length}
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-[#12151E] border border-white/10 p-4 space-y-2.5">
              <h3 className="font-display text-xs font-semibold text-white">
                Quick Test Prompts
              </h3>
              <div className="flex flex-col gap-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendChatPrompt(prompt)}
                    className="text-left text-xs p-2.5 rounded-lg bg-[#0B0D12] border border-white/10 hover:border-sky-400/50 text-slate-200 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Interactive Chat & Voice Playground */}
          <div className="lg:col-span-8 rounded-xl bg-[#12151E] border border-white/10 flex flex-col h-[620px] overflow-hidden">
            <div className="px-4 py-3 bg-[#181C28] border-b border-white/10 flex items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-200">
                VoiceBridge Agent Runtime · LangChain Tool Trace
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ttsEnabled}
                    onChange={(e) => setTtsEnabled(e.target.checked)}
                    className="accent-sky-400"
                  />
                  <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                  <span className="whitespace-nowrap">Speak Replies</span>
                </label>
                <button
                  type="button"
                  onClick={onClearChat}
                  className="text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Clear Chat
                </button>
              </div>
            </div>

            <div
              data-testid="chat-messages-container"
              className="flex-1 p-4 space-y-4 overflow-y-auto scrollbar-thin bg-[#0B0D12]"
            >
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-sky-400 text-slate-950 font-medium'
                        : 'bg-[#12151E] border border-white/10 text-slate-100'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {msg.guardrailBlocked && (
                      <div className="mt-2.5 pt-2.5 border-t border-rose-500/30 flex items-center gap-2 text-xs text-rose-300">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          Guardrail intercepted blocked topic: &ldquo;{msg.guardrailBlocked.matchedTopic}&rdquo;
                        </span>
                      </div>
                    )}

                    {msg.pendingConfirmation && (
                      <div className="mt-3 pt-3 border-t border-amber-500/30 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>
                            Human-in-the-Loop Approval Required ({msg.pendingConfirmation.method}{' '}
                            {msg.pendingConfirmation.path})
                          </span>
                        </div>
                        <pre className="p-2 rounded bg-[#0B0D12] border border-white/10 text-[11px] font-mono text-slate-300 overflow-x-auto">
                          {JSON.stringify(msg.pendingConfirmation.args, null, 2)}
                        </pre>
                        {!msg.pendingConfirmation.resolved ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onResolveConfirmation(msg.pendingConfirmation!, true)
                              }
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap"
                            >
                              Approve &amp; Execute
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onResolveConfirmation(msg.pendingConfirmation!, false)
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/15 hover:border-white/30 text-slate-200 text-xs transition-colors whitespace-nowrap"
                            >
                              Decline Action
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs font-medium text-slate-400">
                            Decision recorded: {msg.pendingConfirmation.resolved}
                          </p>
                        )}
                      </div>
                    )}

                    {msg.trace && (
                      <div className="mt-3 pt-2.5 border-t border-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2 font-mono text-sky-300">
                            <Terminal className="w-3.5 h-3.5" />
                            <span>{msg.trace.toolName}</span>
                            <span className="text-slate-500">·</span>
                            <span className="text-emerald-400 tabular-nums">
                              {msg.trace.status} ({msg.trace.latencyMs}ms)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTraceId(
                                expandedTraceId === msg.id ? null : msg.id,
                              )
                            }
                            className="text-slate-400 hover:text-white underline underline-offset-2"
                          >
                            {expandedTraceId === msg.id ? 'Hide Trace' : 'Inspect Trace'}
                          </button>
                        </div>

                        {expandedTraceId === msg.id && (
                          <div className="mt-2.5 space-y-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5 text-emerald-300">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>{msg.trace.guardrailChecks.join(' · ')}</span>
                            </div>
                            <div>
                              <div className="text-slate-400 mb-1 font-mono">
                                Arguments:
                              </div>
                              <pre className="p-2 rounded bg-[#0B0D12] border border-white/10 font-mono text-slate-300 overflow-x-auto">
                                {JSON.stringify(msg.trace.args, null, 2)}
                              </pre>
                            </div>
                            <div>
                              <div className="text-slate-400 mb-1 font-mono">
                                Captured Response{msg.trace.redactedApplied ? ' (PII Redacted)' : ''}:
                              </div>
                              <pre className="p-2 rounded bg-[#0B0D12] border border-white/10 font-mono text-emerald-300 overflow-x-auto max-h-40 scrollbar-thin">
                                {JSON.stringify(msg.trace.responsePayload, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1 tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 bg-[#181C28] border-t border-white/10 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                  isListening
                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                    : 'bg-[#0B0D12] border-white/10 hover:border-sky-400 text-slate-300'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <label htmlFor="chat-prompt-input" className="sr-only">
                Message to agent
              </label>
              <input
                id="chat-prompt-input"
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask your agent a question or trigger a bound API tool..."
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
              />

              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* TAB B: MICROSERVICE ENDPOINT & SDK */
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl bg-[#12151E] border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-white">
                  Provisioned Microservice Endpoints
                </h2>
                <span className="text-xs font-medium text-emerald-400">
                  Ready for Integration
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-[#0B0D12] border border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-sky-400">REST Invoke URL</div>
                    <div className="text-xs font-mono text-slate-200 truncate mt-0.5">
                      {restUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('rest', restUrl)}
                    className="px-3 py-1.5 rounded-lg bg-[#181C28] border border-white/10 hover:border-white/25 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedKey === 'rest' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'rest' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-[#0B0D12] border border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-sky-400">WebSocket Voice Stream</div>
                    <div className="text-xs font-mono text-slate-200 truncate mt-0.5">
                      {wsUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('ws', wsUrl)}
                    className="px-3 py-1.5 rounded-lg bg-[#181C28] border border-white/10 hover:border-white/25 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedKey === 'ws' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'ws' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-[#0B0D12] border border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-emerald-400">X-VoiceBridge-Key</div>
                    <div
                      data-testid="microservice-api-key"
                      className="text-xs font-mono text-slate-200 truncate mt-0.5"
                    >
                      {agent.apiKey}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRotateApiKey}
                    className="px-3 py-1.5 rounded-lg bg-[#181C28] border border-white/10 hover:border-white/25 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Rotate Key</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#12151E] border border-white/10 overflow-hidden">
              <div className="px-4 py-2.5 bg-[#181C28] border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {(['curl', 'python', 'ts'] as SdkLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setSdkLang(lang)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                        sdkLang === lang
                          ? 'bg-sky-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {lang === 'curl' ? 'cURL' : lang === 'python' ? 'Python' : 'TypeScript'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('sdk', sdkSnippet)}
                  className="text-xs text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
                >
                  {copiedKey === 'sdk' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'sdk' ? 'Copied' : 'Copy Snippet'}</span>
                </button>
              </div>
              <pre className="p-4 bg-[#0B0D12] text-xs font-mono text-slate-200 overflow-x-auto scrollbar-thin leading-relaxed">
                {sdkSnippet}
              </pre>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#12151E] border border-white/10 p-5 space-y-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Simulate Microservice Request
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Execute a simulated POST request against your agent runtime and inspect the JSON envelope.
              </p>
            </div>

            <div>
              <label htmlFor="ms-request-payload" className="block text-[11px] text-slate-400 mb-1">
                Request JSON Payload
              </label>
              <textarea
                id="ms-request-payload"
                rows={5}
                value={msPayloadText}
                onChange={(e) => setMsPayloadText(e.target.value)}
                className="w-full p-3 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              onClick={handleRunMicroservice}
              className="w-full py-2.5 px-4 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors"
            >
              Invoke Microservice Endpoint
            </button>

            <div>
              <div className="text-[11px] text-slate-400 mb-1">Microservice JSON Response</div>
              <pre
                data-testid="ms-response-pre"
                className="p-3 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-emerald-300 overflow-auto max-h-[290px] scrollbar-thin"
              >
                {msResponse
                  ? JSON.stringify(msResponse, null, 2)
                  : '{\n  "status": "ready",\n  "hint": "Click Invoke Microservice Endpoint to test"\n}'}
              </pre>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
