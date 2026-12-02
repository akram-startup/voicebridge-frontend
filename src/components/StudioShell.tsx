import React from 'react';
import { Building2, ChevronRight, Home } from 'lucide-react';
import type { OrganizationProfile, StudioStep } from '../types/voicebridge';

interface StudioShellProps {
  org: OrganizationProfile;
  currentStep: StudioStep;
  boundToolCount: number;
  onSelectStep: (step: StudioStep) => void;
  onGoHome: () => void;
  onSwitchOrg: () => void;
  children: React.ReactNode;
}

const STEPS: Array<{ id: StudioStep; index: string; label: string }> = [
  { id: 'ingest', index: '01', label: 'Ingest OpenAPI' },
  { id: 'verify', index: '02', label: 'Check & Discover' },
  { id: 'agent', index: '03', label: 'Agent & Guardrails' },
  { id: 'deploy', index: '04', label: 'Chat & Microservice' },
];

export const StudioShell: React.FC<StudioShellProps> = ({
  org,
  currentStep,
  boundToolCount,
  onSelectStep,
  onGoHome,
  onSwitchOrg,
  children,
}) => {
  const currentIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F4F6FB]">
      <header className="border-b border-white/10 bg-[#12151E] sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Return to VoiceBridge landing page"
              className="flex items-center gap-2 font-display font-bold text-white hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4 text-sky-400" />
              <span>VoiceBridge</span>
            </button>
            <span className="text-slate-600 hidden sm:inline">/</span>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 min-w-0">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-medium truncate max-w-[180px]">{org.name}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400 truncate hidden lg:inline">{org.env}</span>
            </div>
          </div>

          <nav aria-label="Studio pipeline steps" className="flex items-center gap-1">
            {STEPS.map((step, idx) => {
              const isActive = step.id === currentStep;
              const isCompleted = idx < currentIdx;
              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStep(step.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-sky-400/15 text-sky-300 border border-sky-400/40'
                        : isCompleted
                          ? 'text-emerald-300 hover:bg-white/5 border border-transparent'
                          : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{step.index}</span>
                    <span className="hidden md:inline">{step.label}</span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xl:inline text-xs text-slate-400 tabular-nums">
              Bound Tools: <strong className="text-emerald-400 font-mono">{boundToolCount}</strong>
            </span>
            <button
              type="button"
              onClick={onSwitchOrg}
              className="px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              Switch Org
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-6">
        {children}
      </main>
    </div>
  );
};
