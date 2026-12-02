import React, { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, Play, ShieldAlert } from 'lucide-react';
import type {
  ExecutionMode,
  IngestedEndpoint,
  SpecMetadata,
} from '@voicebridge/shared-types';
import { buildLangChainWrapperCode } from '../lib/responseAnalyzer';
import { methodBadgeClass } from './IngestStage';

interface VerifyStageProps {
  specMeta: SpecMetadata;
  endpoints: IngestedEndpoint[];
  selectedEndpointId: string;
  baseUrlOverride: string;
  authToken: string;
  executionMode: ExecutionMode;
  onSelectEndpoint: (id: string) => void;
  onBaseUrlChange: (val: string) => void;
  onAuthTokenChange: (val: string) => void;
  onExecutionModeChange: (mode: ExecutionMode) => void;
  onParamValueChange: (epId: string, paramName: string, value: string) => void;
  onRequestBodyChange: (epId: string, bodyText: string) => void;
  onRunConnectionCheck: (epId: string) => void;
  onVerifyAll: () => void;
  onUpdateToolField: (epId: string, field: 'name' | 'docstring', value: string) => void;
  onApproveTool: (epId: string) => void;
  onProceedToAgent: () => void;
}

export const VerifyStage: React.FC<VerifyStageProps> = ({
  endpoints,
  selectedEndpointId,
  baseUrlOverride,
  authToken,
  executionMode,
  onSelectEndpoint,
  onBaseUrlChange,
  onAuthTokenChange,
  onExecutionModeChange,
  onParamValueChange,
  onRequestBodyChange,
  onRunConnectionCheck,
  onVerifyAll,
  onUpdateToolField,
  onApproveTool,
  onProceedToAgent,
}) => {
  const [copiedWrapper, setCopiedWrapper] = useState(false);

  const selected =
    endpoints.find((ep) => ep.id === selectedEndpointId) || endpoints[0];

  if (!selected) {
    return (
      <div className="p-10 rounded-xl bg-[#12151E] border border-white/10 text-center text-sm text-slate-400">
        Ingest an OpenAPI specification in Stage 01 to test endpoints.
      </div>
    );
  }

  const wrapperCode = buildLangChainWrapperCode(selected);

  const handleCopyWrapper = () => {
    navigator.clipboard?.writeText(wrapperCode).then(() => {
      setCopiedWrapper(true);
      setTimeout(() => setCopiedWrapper(false), 1800);
    });
  };

  return (
    <section aria-labelledby="verify-heading" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 id="verify-heading" className="font-display text-xl sm:text-2xl font-bold text-white">
            02. Connection Check &amp; Response Capability Discovery
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Execute endpoints with parameter values. VoiceBridge captures the API response payload to infer capabilities and generate the LangChain{' '}
            <code className="font-mono text-sky-300 text-xs">StructuredTool</code> docstring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onVerifyAll}
            className="px-4 py-2 rounded-lg bg-[#12151E] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Auto-Check &amp; Bind All
          </button>
          <button
            type="button"
            onClick={onProceedToAgent}
            className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Configure Agent &amp; Guardrails</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Endpoint Picker */}
        <div className="lg:col-span-3 rounded-xl bg-[#12151E] border border-white/10 overflow-hidden">
          <div className="px-4 py-3 bg-[#181C28] border-b border-white/10 text-xs font-semibold text-slate-300">
            Ingested Endpoints ({endpoints.length})
          </div>
          <div className="p-2.5 space-y-1.5 max-h-[620px] overflow-y-auto scrollbar-thin">
            {endpoints.map((ep) => {
              const isSelected = ep.id === selected.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onSelectEndpoint(ep.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-sky-400/10 border-sky-400/40'
                      : 'bg-[#0B0D12] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${methodBadgeClass(
                        ep.method,
                      )}`}
                    >
                      {ep.method}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {ep.toolConfig.approved
                        ? 'Bound'
                        : ep.tested
                          ? 'Analyzed'
                          : 'Untested'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-white truncate">{ep.path}</div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {ep.toolConfig.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle: Parameter Test Runner & Captured Response */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl bg-[#12151E] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border shrink-0 ${methodBadgeClass(
                    selected.method,
                  )}`}
                >
                  {selected.method}
                </span>
                <span className="text-xs font-mono text-white truncate">
                  {selected.path}
                </span>
              </div>

              <select
                aria-label="Connection execution mode"
                value={executionMode}
                onChange={(e) => onExecutionModeChange(e.target.value as ExecutionMode)}
                className="text-xs bg-[#0B0D12] border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="simulated">Simulated Sandbox</option>
                <option value="live">Live HTTP Fetch</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="verify-base-url" className="block text-[11px] text-slate-400 mb-1">
                  Base URL
                </label>
                <input
                  id="verify-base-url"
                  type="text"
                  value={baseUrlOverride}
                  onChange={(e) => onBaseUrlChange(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label htmlFor="verify-auth-header" className="block text-[11px] text-slate-400 mb-1">
                  Auth Header
                </label>
                <input
                  id="verify-auth-header"
                  type="text"
                  value={authToken}
                  onChange={(e) => onAuthTokenChange(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {selected.params.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No path or query parameters defined for this endpoint.
                </p>
              ) : (
                selected.params.map((p) => (
                  <div key={`${selected.id}-${p.name}`}>
                    <label
                      htmlFor={`param-${selected.id}-${p.name}`}
                      className="flex items-center justify-between text-[11px] text-slate-400 mb-1"
                    >
                      <span>
                        <span className="font-mono text-slate-200">{p.name}</span> · {p.in} · {p.type}
                      </span>
                      {p.required && <span className="text-rose-400">required</span>}
                    </label>
                    <input
                      id={`param-${selected.id}-${p.name}`}
                      type="text"
                      value={selected.paramValues[p.name] ?? ''}
                      onChange={(e) =>
                        onParamValueChange(selected.id, p.name, e.target.value)
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                ))
              )}
            </div>

            {selected.requestBodyText && (
              <div>
                <label htmlFor="verify-json-body" className="block text-[11px] text-slate-400 mb-1">
                  JSON Request Body
                </label>
                <textarea
                  id="verify-json-body"
                  rows={4}
                  value={selected.requestBodyText}
                  onChange={(e) => onRequestBodyChange(selected.id, e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => onRunConnectionCheck(selected.id)}
              className="w-full py-2.5 px-4 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Connection Check &amp; Analyze Response</span>
            </button>
          </div>

          <div className="rounded-xl bg-[#12151E] border border-white/10 overflow-hidden">
            <div className="px-4 py-2.5 bg-[#181C28] border-b border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Captured API Response Snapshot
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {selected.testResult ? (
                  <span className="text-emerald-400">
                    HTTP {selected.testResult.status} · {selected.testResult.latencyMs}ms
                  </span>
                ) : (
                  'Not tested yet'
                )}
              </span>
            </div>
            <pre
              data-testid="captured-response-pre"
              className="p-4 bg-[#0B0D12] text-xs font-mono text-emerald-300 overflow-auto max-h-[250px] scrollbar-thin"
            >
              {selected.testResult
                ? JSON.stringify(selected.testResult.responseJson, null, 2)
                : 'Run a connection check to capture a copy of the API response payload.'}
            </pre>
          </div>
        </div>

        {/* Right: LangChain StructuredTool Synthesis */}
        <div className="lg:col-span-4 rounded-xl bg-[#12151E] border border-white/10 p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                LangChain StructuredTool Synthesis
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Auto-generated from OpenAPI + response analysis
              </p>
            </div>
            <span
              data-testid="tool-status-label"
              className={`text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                selected.toolConfig.approved
                  ? 'text-emerald-400'
                  : selected.tested
                    ? 'text-sky-300'
                    : 'text-amber-300'
              }`}
            >
              {selected.toolConfig.approved && <CheckCircle2 className="w-3.5 h-3.5" />}
              {selected.toolConfig.approved
                ? 'Approved & Bound'
                : selected.tested
                  ? 'Response Analyzed'
                  : 'Awaiting Check'}
            </span>
          </div>

          <div className="rounded-lg bg-[#0B0D12] border border-white/10 p-3 space-y-2">
            <div className="text-[11px] font-semibold text-sky-400">
              Response Intelligence
            </div>
            {selected.analysis ? (
              <div className="space-y-2 text-xs">
                <ul className="space-y-1 text-slate-300">
                  {selected.analysis.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-1.5">
                      <span className="text-sky-400">·</span>
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
                {selected.analysis.hasPii && (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>PII detected: {selected.analysis.piiFields.join(', ')}</span>
                  </div>
                )}
                <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
                  Observed schema: {selected.analysis.fields.slice(0, 6).join(', ')}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Execute a connection check to inspect output fields, entity types, and PII indicators.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="tool-name-input" className="block text-[11px] text-slate-400 mb-1">
              Tool Function Name (snake_case)
            </label>
            <input
              id="tool-name-input"
              type="text"
              value={selected.toolConfig.name}
              onChange={(e) => onUpdateToolField(selected.id, 'name', e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-sky-300 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label htmlFor="tool-docstring-input" className="block text-[11px] text-slate-400 mb-1">
              Synthesized Agent Docstring (Editable)
            </label>
            <textarea
              id="tool-docstring-input"
              rows={4}
              value={selected.toolConfig.docstring}
              onChange={(e) => onUpdateToolField(selected.id, 'docstring', e.target.value)}
              className="w-full p-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400 leading-relaxed"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-slate-400">LangChain Python Wrapper</span>
              <button
                type="button"
                onClick={handleCopyWrapper}
                className="text-[11px] text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
              >
                {copiedWrapper ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedWrapper ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-[#0B0D12] border border-white/10 text-[11px] font-mono text-slate-300 overflow-auto max-h-[180px] scrollbar-thin">
              {wrapperCode}
            </pre>
          </div>

          <button
            type="button"
            onClick={() => onApproveTool(selected.id)}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            Approve Tool &amp; Bind to Agent
          </button>
        </div>
      </div>
    </section>
  );
};
