import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { OrganizationProfile } from '../types/voicebridge';
import { toSnakeCase } from '../lib/openapiParser';

interface AuthModalProps {
  isOpen: boolean;
  initialOrg: OrganizationProfile;
  onClose: () => void;
  onSubmit: (org: OrganizationProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialOrg,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState(initialOrg.name);
  const [email, setEmail] = useState(initialOrg.email);
  const [env, setEnv] = useState(initialOrg.env);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      setError('Organization name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid work email address.');
      return;
    }
    setError('');
    onSubmit({
      name: cleanName,
      slug: toSnakeCase(cleanName).replace(/_/g, '-'),
      email: cleanEmail,
      env,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#12151E] border border-white/10 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 id="auth-modal-title" className="text-lg font-semibold text-white">
            Sign in to VoiceBridge
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close organization login dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-400 mb-5">
          Configure your organization workspace to ingest OpenAPI specs, verify live connections, and deploy guardrailed agents.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="org-name-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Organization Name
            </label>
            <input
              id="org-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Commerce Inc."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label htmlFor="org-email-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Work Email
            </label>
            <input
              id="org-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="architect@acme-commerce.io"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label htmlFor="org-env-select" className="block text-xs font-medium text-slate-300 mb-1.5">
              Workspace Environment
            </label>
            <select
              id="org-env-select"
              value={env}
              onChange={(e) => setEnv(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            >
              <option value="Production Sandbox">Production Sandbox (US-East)</option>
              <option value="EU Compliance Vault">EU Compliance Vault (Frankfurt)</option>
              <option value="Staging Dev">Staging Dev</option>
            </select>
          </div>

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Enter Studio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
