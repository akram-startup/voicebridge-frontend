import React, { useState } from 'react';
import { ArrowRight, Code2, ShieldCheck, Terminal, Workflow } from 'lucide-react';

interface LandingPageProps {
  onOpenStudio: () => void;
  onOpenLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenStudio,
  onOpenLogin,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F4F6FB]">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-white/10 bg-[#0B0D12]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            VoiceBridge
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#pipeline"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pipeline
            </a>
            <a
              href="#capabilities"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#guardrails"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Guardrails
            </a>
            <a
              href="#microservice"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Microservice
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenStudio}
            className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            Open Studio
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 min-w-0 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-sky-400 mb-4">
                OpenAPI YAML · Response Analysis · LangChain StructuredTool
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
              >
                Turn your OpenAPI specs into verified AI and voice agents
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Ingest organization OpenAPI YAML files, run live connection checks so VoiceBridge learns real response schemas, wrap endpoints as LangChain{' '}
                <code className="font-mono text-sm text-sky-300">StructuredTools</code> with company guardrails, and ship immediately as a chat workspace or REST microservice.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="px-6 py-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Launch Interactive Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-6 py-3 rounded-lg bg-[#12151E] border border-white/15 hover:border-white/30 text-white font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In as Organization
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="w-full rounded-xl overflow-hidden border border-white/10 bg-[#12151E] aspect-video lg:aspect-auto lg:h-full relative">
                {!imgFailed ? (
                  <img
                    src="/src/assets/images/hero_voicebridge_architecture_1795953791540.jpg"
                    alt="VoiceBridge hardware-inspired acoustic and fiber-optic API routing architecture"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#12151E] via-[#161B28] to-[#0B0D12] text-center">
                    <Workflow className="w-10 h-10 text-sky-400 mb-3" />
                    <p className="font-display font-semibold text-white">
                      VoiceBridge Compilation Pipeline
                    </p>
                    <p className="text-sm text-slate-400 mt-1">
                      OpenAPI Spec to Verified LangChain Tooling
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Pipeline Row Below Hero */}
          <div
            id="pipeline"
            className="mt-14 pt-10 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <div>
              <p className="font-mono text-xs text-sky-400 tabular-nums mb-1.5">01. Ingestion</p>
              <h2 className="font-display text-base font-semibold text-white mb-1.5">
                Ingest OpenAPI YAML
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Upload or paste OpenAPI 3.x YAML/JSON files to extract paths, methods, schemas, and auth headers.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-sky-400 tabular-nums mb-1.5">02. Verification</p>
              <h2 className="font-display text-base font-semibold text-white mb-1.5">
                Check Live Connections
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Test each endpoint with real values. VoiceBridge snapshots responses to infer capabilities and docstrings.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-sky-400 tabular-nums mb-1.5">03. Binding</p>
              <h2 className="font-display text-base font-semibold text-white mb-1.5">
                Wrap Tools &amp; Guardrails
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generate Pydantic-typed LangChain wrappers and bind company voice, PII redaction, and write approvals.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-sky-400 tabular-nums mb-1.5">04. Runtime</p>
              <h2 className="font-display text-base font-semibold text-white mb-1.5">
                Deploy Chat &amp; Microservice
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Test conversations with voice and tool traces, or invoke the agent through its REST and WebSocket APIs.
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="capabilities" className="border-t border-white/10 bg-[#0E1118]">
          <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                Why connection checks power better tool calls
              </h2>
              <p className="mt-3 text-slate-300 text-base leading-relaxed">
                Static OpenAPI documents rarely tell an LLM what fields an endpoint actually returns in production. VoiceBridge bridges that gap during onboarding.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 min-w-0 rounded-xl bg-[#12151E] border border-white/10 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 text-sky-400 mb-4">
                    <Code2 className="w-5 h-5" />
                    <span className="text-xs font-medium">Response-Grounded Synthesis</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white mb-2">
                    Copy the live API response to write the LangChain docstring
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">
                    When your engineer runs a connection check with sample parameters, VoiceBridge inspects the captured JSON payload—detecting nested lists, return keys, PII fields, and HTTP mutation semantics—and drafts an accurate <code className="font-mono text-sky-300">StructuredTool</code> wrapper.
                  </p>
                </div>

                <div className="rounded-lg bg-[#0B0D12] border border-white/10 p-4 font-mono text-xs text-slate-300 overflow-x-auto max-w-full">
                  <pre className="leading-relaxed">{`class GetOrderStatusInput(BaseModel):
    order_id: str = Field(..., description="path parameter (string)")

get_order_status_tool = StructuredTool.from_function(
    func=_invoke_get_order_status,
    name="get_order_status",
    description="Verified API response exposes: [order_id, status, carrier, tracking_number, estimated_delivery].",
    args_schema=GetOrderStatusInput,
)`}</pre>
                </div>
              </div>

              <div className="lg:col-span-5 min-w-0 flex flex-col gap-6">
                <div
                  id="guardrails"
                  className="flex-1 rounded-xl bg-[#12151E] border border-white/10 p-6"
                >
                  <div className="flex items-center gap-2.5 text-emerald-400 mb-3">
                    <ShieldCheck className="w-5 h-5" />
                    <span className="text-xs font-medium">Enterprise Guardrail Engine</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mb-2">
                    Approval gates, PII masking, and strict grounding
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Pause before executing mutating <code className="font-mono text-slate-200">POST/DELETE</code> endpoints, automatically mask emails and phone numbers from tool payloads, and block restricted topics with deterministic fallback responses.
                  </p>
                </div>

                <div
                  id="microservice"
                  className="flex-1 rounded-xl bg-[#12151E] border border-white/10 p-6"
                >
                  <div className="flex items-center gap-2.5 text-sky-400 mb-3">
                    <Terminal className="w-5 h-5" />
                    <span className="text-xs font-medium">Multi-Channel Delivery</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mb-2">
                    Interactive chat, voice input, and microservice endpoints
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Test every bound tool directly in the VoiceBridge playground with full execution traces, or copy ready-to-run cURL, Python, and TypeScript calls for your backend services.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#12151E] border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Ready to connect your first OpenAPI spec?
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Explore preloaded Commerce, FinTech, and Healthcare specs or drop in your own YAML file.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenStudio}
                className="px-6 py-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Open VoiceBridge Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>VoiceBridge · OpenAPI Agent &amp; Voice Microservice Platform</span>
          <span>Frontend Workspace Prototype · Backend integration ready in stages</span>
        </div>
      </footer>
    </div>
  );
};
