"use client";
import { useState, useEffect } from "react";
import { safeGetItem, safeRemoveItem } from "@/lib/storage";

interface CloudAccount {
  provider: "aws" | "gcp" | "azure";
  account: string;
  label: string;
}

interface Props {
  onAccountConnected?: (account: CloudAccount) => void;
}

const PROVIDERS = [
  {
    id: "aws" as const,
    name: "Amazon Web Services",
    shortName: "AWS",
    loginPath: "/mock/aws",
    localKey: "lumio_aws_connected",
    accountKey: "lumio_aws_account",
    color: "#FF9900",
    bg: "rgba(255,153,0,0.08)",
    border: "rgba(255,153,0,0.3)",
  },
  {
    id: "gcp" as const,
    name: "Google Cloud Platform",
    shortName: "GCP",
    loginPath: "/mock/gcp",
    localKey: "lumio_gcp_connected",
    accountKey: "lumio_gcp_account",
    color: "#4285F4",
    bg: "rgba(66,133,244,0.08)",
    border: "rgba(66,133,244,0.3)",
  },
  {
    id: "azure" as const,
    name: "Microsoft Azure",
    shortName: "Azure",
    loginPath: "/mock/azure",
    localKey: "lumio_azure_connected",
    accountKey: "lumio_azure_account",
    color: "#0078D4",
    bg: "rgba(0,120,212,0.08)",
    border: "rgba(0,120,212,0.3)",
  },
];

function AWSLogo() {
  return (
    <svg viewBox="0 0 80 40" width="56" height="28" fill="none">
      <path d="M20 28c-5.5 4-13.5 6-20 6 0-.3.1-.4.2-.4 5.2-3 11.5-4.6 18.2-4.6.5 0 .9 0 1.3.1-.8-.6-2-1.1-3-1.7-1.3-.6-2.6-1.3-3.8-2.1-1.2-.8-2.2-1.8-3-3-.8-1.2-1.1-2.6-.6-3.9.3-.9.8-1.6 1.7-2.1.7-.4 1.5-.7 2.4-.9.8-.1 1.7-.1 2.5.1.8.3 1.5.6 2.1 1.1 1 .9 1.6 2.2 1.6 3.6 0 .8-.2 1.7-.6 2.4-.4.8-.9 1.5-1.5 2.1l-.8.7 1.2.6c1.9.9 3.9 1.8 5.3 3.5.3.4.6.8.7 1.3.1.4 0 .9-.2 1.2-.2.3-.5.6-.8.7-.4.1-.8.1-1.1 0-.4-.1-.7-.3-1-.5z" fill="#FF9900"/>
      <text x="26" y="28" fill="#232F3E" fontSize="13" fontWeight="700" fontFamily="Arial, sans-serif">AWS</text>
    </svg>
  );
}

function GCPLogo() {
  return (
    <svg viewBox="0 0 80 40" width="56" height="28">
      <path d="M38 6L28 25H48L38 6Z" fill="#EA4335" opacity="0.9"/>
      <path d="M28 25H18L28 6L33 15.5L28 25Z" fill="#FBBC04" opacity="0.9"/>
      <path d="M48 25H58L48 6L43 15.5L48 25Z" fill="#4285F4" opacity="0.9"/>
      <path d="M18 25H58V31H18Z" fill="#34A853" opacity="0.7"/>
    </svg>
  );
}

function AzureLogo() {
  return (
    <svg viewBox="0 0 80 40" width="56" height="28">
      <path d="M5 2H22L12 38H5L5 2Z" fill="#0078D4"/>
      <path d="M22 2L36 26L29 38H12L22 2Z" fill="#50E6FF" opacity="0.85"/>
      <path d="M36 26H60L36 38H29L36 26Z" fill="#0078D4" opacity="0.75"/>
    </svg>
  );
}

const LOGOS: Record<string, () => JSX.Element> = {
  aws: AWSLogo,
  gcp: GCPLogo,
  azure: AzureLogo,
};

export default function CloudProviderConnector({ onAccountConnected }: Props) {
  const [mounted, setMounted] = useState(false);
  const [connected, setConnected] = useState<Record<string, boolean>>({});
  const [accounts, setAccounts] = useState<Record<string, string>>({});

  // Only runs on client — safe to use localStorage here
  useEffect(() => {
    setMounted(true);
    const state: Record<string, boolean> = {};
    const accs: Record<string, string> = {};
    PROVIDERS.forEach(p => {
      state[p.id] = safeGetItem(p.localKey) === "true";
      accs[p.id] = safeGetItem(p.accountKey) || "";
    });
    setConnected(state);
    setAccounts(accs);
  }, []);

  // Handle redirect back from mock login page
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      const provider = url.searchParams.get("cloud_connected") as "aws" | "gcp" | "azure" | null;
      if (!provider) return;
      const prov = PROVIDERS.find(p => p.id === provider);
      if (!prov) return;
      const account = safeGetItem(prov.accountKey) || "";
      setConnected(prev => ({ ...prev, [provider]: true }));
      setAccounts(prev => ({ ...prev, [provider]: account }));
      onAccountConnected?.({ provider, account, label: prov.name });
      url.searchParams.delete("cloud_connected");
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  }, [onAccountConnected]);

  const handleConnect = (provider: typeof PROVIDERS[0]) => {
    if (typeof window === "undefined") return;
    try {
      const returnUrl = window.location.href;
      window.location.href = `${provider.loginPath}?return=${encodeURIComponent(returnUrl)}`;
    } catch {
      // ignore
    }
  };

  const handleDisconnect = (providerId: string) => {
    const prov = PROVIDERS.find(p => p.id === providerId);
    if (!prov) return;
    safeRemoveItem(prov.localKey);
    safeRemoveItem(prov.accountKey);
    setConnected(prev => ({ ...prev, [providerId]: false }));
    setAccounts(prev => ({ ...prev, [providerId]: "" }));
  };

  // Render a skeleton until client hydration is complete
  if (!mounted) {
    return (
      <div className="space-y-3">
        {PROVIDERS.map(p => (
          <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl border border-aws-border bg-aws-dark-3 animate-pulse h-16" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-aws-text-dim mb-2 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-aws-text-dim" />
        Simulate OAuth login to connect a cloud provider
      </div>
      {PROVIDERS.map(provider => {
        const Logo = LOGOS[provider.id];
        const isConnected = connected[provider.id];
        const account = accounts[provider.id];
        return (
          <div
            key={provider.id}
            className="flex items-center gap-3 p-3 rounded-xl border transition-all duration-300"
            style={{
              background: isConnected ? provider.bg : "rgba(22,27,41,0.5)",
              borderColor: isConnected ? provider.border : "rgba(42,51,80,0.6)",
            }}
          >
            <div className="flex-shrink-0 w-16 flex items-center justify-center">
              <Logo />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{provider.name}</div>
              {isConnected && account && (
                <div className="text-xs text-aws-text-dim truncate mt-0.5">{account}</div>
              )}
            </div>
            {isConnected ? (
              <div className="flex items-center gap-2 flex-shrink-0">
                <span
                  className="text-xs px-2 py-1 rounded-full flex items-center gap-1"
                  style={{ background: provider.bg, color: provider.color, border: `1px solid ${provider.border}` }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: provider.color }} />
                  Connected
                </span>
                <button
                  onClick={() => handleDisconnect(provider.id)}
                  className="text-xs text-aws-text-dim hover:text-aws-text px-2 py-1 rounded border border-aws-border hover:border-aws-border-light transition-all"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleConnect(provider)}
                className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all hover:scale-105 active:scale-95"
                style={{ borderColor: provider.border, color: provider.color, background: "transparent" }}
                onMouseEnter={e => (e.currentTarget.style.background = provider.bg)}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                Connect
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
