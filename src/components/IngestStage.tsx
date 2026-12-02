import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FileCode2, Upload } from 'lucide-react';
import type { IngestedEndpoint, SpecMetadata, SampleSpecKey } from '@voicebridge/shared-types';
import { SAMPLE_SPECS } from '../lib/sampleSpecs';

interface IngestStageProps {
  yamlText: string;
  specMeta: SpecMetadata;
  endpoints: IngestedEndpoint[];
  parseError: string | null;
  onYamlChange: (text: string) => void;
  onParseSpec: (rawText?: string) => void;
  onLoadSample: (key: SampleSpecKey) => void;
  onProceedToVerify: () => void;
}

export function methodBadgeClass(method: string): string {
  switch (method.toUpperCase()) {
    case 'GET':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'POST':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'PUT':
    case 'PATCH':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    default:
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
}

export const IngestStage: React.FC<IngestStageProps> = ({
  yamlText,
  specMeta,
  endpoints,
  parseError,
  onYamlChange,
  onParseSpec,
  onLoadSample,
  onProceedToVerify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      onYamlChange(content);
      onParseSpec(content);
    };
    reader.readAsText(file);
  };

  return (
    <section aria-labelledby="ingest-heading" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 id="ingest-heading" className="font-display text-xl sm:text-2xl font-bold text-white">
            01. OpenAPI Specification Ingestion
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload or edit an OpenAPI 3.x YAML or JSON file. VoiceBridge extracts endpoints, path/query parameters, and request schemas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Sample specs:</span>
          {(Object.keys(SAMPLE_SPECS) as SampleSpecKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onLoadSample(key)}
              className="px-3 py-1.5 rounded-lg bg-[#12151E] border border-white/10 hover:border-sky-400/50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {SAMPLE_SPECS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Upload + YAML Editor */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
              dragging
                ? 'border-sky-400 bg-sky-400/10'
                : 'border-white/15 bg-[#12151E] hover:border-white/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".yaml,.yml,.json"
              aria-label="Upload OpenAPI YAML or JSON file"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-6 h-6 text-sky-400" />
              <p className="text-sm font-medium text-white">
                Drop an OpenAPI <code className="font-mono text-sky-300">.yaml</code> or{' '}
                <code className="font-mono text-sky-300">.json</code> file here
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 px-3.5 py-1.5 rounded-lg bg-[#181C28] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                Browse Local Files
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#12151E] border border-white/10 overflow-hidden">
            <div className="px-4 py-2.5 bg-[#181C28] border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <FileCode2 className="w-4 h-4 text-sky-400" />
                <span>openapi.yaml</span>
              </div>
              <button
                type="button"
                onClick={() => onParseSpec()}
                className="px-3.5 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
              >
                Parse &amp; Ingest Spec
              </button>
            </div>

            <label htmlFor="openapi-yaml-editor" className="sr-only">
              OpenAPI YAML Editor
            </label>
            <textarea
              id="openapi-yaml-editor"
              value={yamlText}
              onChange={(e) => onYamlChange(e.target.value)}
              spellCheck={false}
              rows={17}
              className="w-full p-4 bg-[#0B0D12] text-xs font-mono text-slate-200 focus:outline-none scrollbar-thin resize-y leading-relaxed"
            />
          </div>

          {parseError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
            >
              {parseError}
            </div>
          )}
        </div>

        {/* Right: Parsed Endpoints Inventory */}
        <div className="lg:col-span-6 rounded-xl bg-[#12151E] border border-white/10 flex flex-col overflow-hidden">
          <div className="p-4 bg-[#181C28] border-b border-white/10 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display font-semibold text-white text-sm truncate">
                {specMeta.title}
              </h2>
              <p className="text-xs text-slate-400 font-mono truncate mt-0.5">
                v{specMeta.version} · {specMeta.baseUrl}
              </p>
            </div>
            <span className="text-xs font-mono text-sky-300 tabular-nums whitespace-nowrap shrink-0">
              {endpoints.length} endpoints
            </span>
          </div>

          <div
            data-testid="ingested-endpoints-list"
            className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[480px] scrollbar-thin"
          >
            {endpoints.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">
                No endpoints ingested yet. Load a sample spec or parse your YAML.
              </div>
            ) : (
              endpoints.map((ep) => (
                <div
                  key={ep.id}
                  className="p-3.5 rounded-lg bg-[#0B0D12] border border-white/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 mb-1">
                      <span
                        className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border ${methodBadgeClass(
                          ep.method,
                        )}`}
                      >
                        {ep.method}
                      </span>
                      <span className="text-xs font-mono text-white truncate">
                        {ep.path}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{ep.summary}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-1.5">
                      Tool: <span className="text-slate-300">{ep.toolConfig.name}</span>
                      {ep.params.length > 0 && (
                        <>
                          {' '}
                          · Params:{' '}
                          <span className="text-slate-300">
                            {ep.params.map((p) => p.name).join(', ')}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <span
                    className={`text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      ep.tested ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {ep.tested && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {ep.tested ? 'Verified' : 'Pending'}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-[#181C28] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Next: Run connection checks to snapshot live responses and generate docstrings.
            </span>
            <button
              type="button"
              onClick={onProceedToVerify}
              disabled={endpoints.length === 0}
              className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Proceed to Connection Check</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
