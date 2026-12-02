import React from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { AgentConfig, IngestedEndpoint, OrganizationProfile } from '@voicebridge/shared-types';
import { methodBadgeClass } from './IngestStage';

interface AgentStageProps {
  org: OrganizationProfile;
  endpoints: IngestedEndpoint[];
  agent: AgentConfig;
  onToggleBoundTool: (epId: string) => void;
  onUpdateAgent: (patch: Partial<AgentConfig>) => void;
  onUpdateGuardrails: (patch: Partial<AgentConfig['guardrails']>) => void;
  onProceedToDeploy: () => void;
}

export const AgentStage: React.FC<AgentStageProps> = ({
  org,
  endpoints,
  agent,
  onToggleBoundTool,
  onUpdateAgent,
  onUpdateGuardrails,
  onProceedToDeploy,
}) => {
  const boundNames = endpoints
    .filter((ep) => agent.boundToolIds.includes(ep.id))
    .map((ep) => ep.toolConfig.name);

  const compiledSystemPrompt = `You are ${agent.name || 'Aria'}, representing ${org.name}. Tone: ${agent.tone}. Role: ${agent.role} Company Policy: ${agent.companyContext} Callable Tools: [${boundNames.join(', ') || 'none'}]. Guardrails: ${
    agent.guardrails.confirmWrites ? 'Confirm write operations. ' : ''
  }${agent.guardrails.redactPii ? 'Redact PII. ' : ''}${
    agent.guardrails.strictGrounding ? 'Strict API grounding only.' : ''
  }`;

  return (
    <section aria-labelledby="agent-heading" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 id="agent-heading" className="font-display text-xl sm:text-2xl font-bold text-white">
            03. Agent Binding, Brand Character &amp; Guardrails
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Bind verified LangChain tools to your agent, configure organization persona and policies, and enforce runtime guardrails.
          </p>
        </div>

        <button
          type="button"
          onClick={onProceedToDeploy}
          className="px-5 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>Deploy to Chat &amp; Microservice</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Column 1: Bind Tools */}
        <div className="lg:col-span-4 rounded-xl bg-[#12151E] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-white">
              Callable StructuredTools
            </h2>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {agent.boundToolIds.length} bound
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Select which API wrappers are exposed to the LangChain agent executor.
          </p>

          <div className="space-y-2.5 max-h-[470px] overflow-y-auto scrollbar-thin pr-1">
            {endpoints.map((ep) => {
              const checked = agent.boundToolIds.includes(ep.id);
              return (
                <label
                  key={ep.id}
                  className={`block p-3 rounded-lg border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-sky-400/10 border-sky-400/40'
                      : 'bg-[#0B0D12] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleBoundTool(ep.id)}
                      className="mt-1 accent-sky-400"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-medium text-white truncate">
                          {ep.toolConfig.name}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${methodBadgeClass(
                            ep.method,
                          )}`}
                        >
                          {ep.method}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {ep.toolConfig.docstring}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                        {ep.tested ? (
                          <span className="text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Response verified
                          </span>
                        ) : (
                          <span className="text-amber-300 inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Unverified connection
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Column 2: Company Persona & Character */}
        <div className="lg:col-span-4 rounded-xl bg-[#12151E] border border-white/10 p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-white">
            Company Details &amp; Agent Character
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="agent-name-input" className="block text-[11px] text-slate-400 mb-1">
                Agent Name
              </label>
              <input
                id="agent-name-input"
                type="text"
                value={agent.name}
                onChange={(e) => onUpdateAgent({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label htmlFor="agent-tone-select" className="block text-[11px] text-slate-400 mb-1">
                Voice &amp; Tone
              </label>
              <select
                id="agent-tone-select"
                value={agent.tone}
                onChange={(e) =>
                  onUpdateAgent({
                    tone: e.target.value as AgentConfig['tone'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              >
                <option value="Empathetic & Concise">Empathetic &amp; Concise</option>
                <option value="Formal Enterprise">Formal Enterprise</option>
                <option value="Friendly & Proactive">Friendly &amp; Proactive</option>
                <option value="Technical Specialist">Technical Specialist</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="agent-role-input" className="block text-[11px] text-slate-400 mb-1">
              Role &amp; Behavioral Character
            </label>
            <textarea
              id="agent-role-input"
              rows={3}
              value={agent.role}
              onChange={(e) => onUpdateAgent({ role: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400 leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="agent-context-input" className="block text-[11px] text-slate-400 mb-1">
              Company-Specific Context &amp; Policies
            </label>
            <textarea
              id="agent-context-input"
              rows={4}
              value={agent.companyContext}
              onChange={(e) => onUpdateAgent({ companyContext: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400 leading-relaxed"
            />
          </div>

          <div className="rounded-lg bg-[#0B0D12] border border-white/10 p-3">
            <div className="text-[11px] font-semibold text-sky-400 mb-1">
              Compiled System Prompt Preview
            </div>
            <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
              {compiledSystemPrompt}
            </p>
          </div>
        </div>

        {/* Column 3: Guardrails Engine */}
        <div className="lg:col-span-4 rounded-xl bg-[#12151E] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-white">
              Runtime Guardrails
            </h2>
            <span className="text-xs font-medium text-emerald-400">Enforced</span>
          </div>

          <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0D12] border border-white/10 cursor-pointer hover:border-white/20">
            <input
              type="checkbox"
              checked={agent.guardrails.confirmWrites}
              onChange={(e) =>
                onUpdateGuardrails({ confirmWrites: e.target.checked })
              }
              className="mt-0.5 accent-sky-400"
            />
            <div>
              <div className="text-xs font-medium text-white">
                Human-in-the-Loop for Write Actions
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Pause and require explicit confirmation before executing POST, PUT, PATCH, or DELETE tools.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0D12] border border-white/10 cursor-pointer hover:border-white/20">
            <input
              type="checkbox"
              checked={agent.guardrails.redactPii}
              onChange={(e) =>
                onUpdateGuardrails({ redactPii: e.target.checked })
              }
              className="mt-0.5 accent-sky-400"
            />
            <div>
              <div className="text-xs font-medium text-white">
                Automatic PII &amp; Credential Redaction
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Mask emails, phone numbers, card suffixes, and secrets in tool outputs.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0D12] border border-white/10 cursor-pointer hover:border-white/20">
            <input
              type="checkbox"
              checked={agent.guardrails.strictGrounding}
              onChange={(e) =>
                onUpdateGuardrails({ strictGrounding: e.target.checked })
              }
              className="mt-0.5 accent-sky-400"
            />
            <div>
              <div className="text-xs font-medium text-white">
                Strict API Grounding
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Prevent answers unless backed by verified bound StructuredTool responses.
              </div>
            </div>
          </label>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="guardrail-max-calls" className="text-slate-300">
                Max Tool Calls per Turn
              </label>
              <span className="font-mono text-sky-300 tabular-nums font-semibold">
                {agent.guardrails.maxCalls}
              </span>
            </div>
            <input
              id="guardrail-max-calls"
              type="range"
              min={1}
              max={6}
              value={agent.guardrails.maxCalls}
              onChange={(e) =>
                onUpdateGuardrails({ maxCalls: Number(e.target.value) })
              }
              className="w-full accent-sky-400"
            />
          </div>

          <div>
            <label htmlFor="guardrail-blocked-topics" className="block text-[11px] text-slate-400 mb-1">
              Blocked Topics (comma-separated)
            </label>
            <input
              id="guardrail-blocked-topics"
              type="text"
              value={agent.guardrails.blockedTopics.join(', ')}
              onChange={(e) =>
                onUpdateGuardrails({
                  blockedTopics: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label htmlFor="guardrail-fallback-msg" className="block text-[11px] text-slate-400 mb-1">
              Fallback Escalation Message
            </label>
            <input
              id="guardrail-fallback-msg"
              type="text"
              value={agent.guardrails.fallbackMsg}
              onChange={(e) =>
                onUpdateGuardrails({ fallbackMsg: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
