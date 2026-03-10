"use client";

import { useState, useCallback, useRef } from "react";
import type { ParsedFile } from "@/lib/types";
import { SAMPLE_REPO_FILES } from "@/lib/sampleData";
import GitHubConnector from "@/components/GitHubConnector";
import CloudProviderConnector from "@/components/CloudProviderConnector";
import ArchitecturalAI from "@/components/ArchitecturalAI";
import { safeSetWindowKey } from "@/lib/storage";

interface Props {
  onFilesReady: (files: ParsedFile[], isSimulated: boolean) => void;
}

type Mode = "none" | "github" | "upload" | "cloud";
type Panel = "connect" | "chat";

export default function Step1FileInput({ onFilesReady }: Props) {
  const [mode, setMode] = useState<Mode>("none");
  const [panel, setPanel] = useState<Panel>("connect");
  const [uploadedFiles, setUploadedFiles] = useState<ParsedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ParsedFile | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [repoInfo, setRepoInfo] = useState<{ owner: string; repo: string; branch: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileRead = async (file: File): Promise<ParsedFile> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        const isTf = file.name.endsWith(".tf") || file.name.endsWith(".tfvars");
        const isK8s = file.name.endsWith(".yaml") || file.name.endsWith(".yml");
        resolve({
          name: file.name,
          type: isTf ? "terraform" : isK8s ? "kubernetes" : "unknown",
          content,
          size: `${(file.size / 1024).toFixed(1)} KB`,
        });
      };
      reader.readAsText(file);
    });
  };

  const handleFilesDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f =>
      f.name.endsWith(".tf") || f.name.endsWith(".yaml") || f.name.endsWith(".yml") || f.name.endsWith(".tfvars")
    );
    if (!files.length) return;
    const parsed = await Promise.all(files.map(handleFileRead));
    setUploadedFiles(prev => [...prev, ...parsed]);
    setMode("upload");
  }, []);

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const parsed = await Promise.all(files.map(handleFileRead));
    setUploadedFiles(prev => [...prev, ...parsed]);
    setMode("upload");
    e.target.value = "";
  };

  const handleGitHubFiles = (files: ParsedFile[], isSimulated: boolean, info?: { owner: string; repo: string; branch: string }) => {
    if (info) setRepoInfo(info);
    onFilesReady(files, isSimulated);
  };

  const handleSimulatedRepo = () => {
    onFilesReady(SAMPLE_REPO_FILES as ParsedFile[], true);
  };

  const filesToShow = mode === "upload" ? uploadedFiles : [];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10 animate-fade-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-aws-orange/10 border border-aws-orange/20 text-aws-orange text-xs font-medium mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-aws-orange animate-pulse" />
          Step 1 of 5 — Infrastructure Input
        </div>
        <h1 className="text-4xl font-black mb-3 tracking-tight">Connect Your Infrastructure</h1>
        <p className="text-aws-text-muted text-lg max-w-2xl mx-auto">
          Upload Terraform or Kubernetes files, connect GitHub with a real PAT token, or simulate cloud provider login.
        </p>
      </div>

      {/* Tab selector for main panel */}
      <div className="flex gap-2 mb-6 justify-center">
        {[
          { key: "connect" as Panel, label: "🔗 Connect & Upload", desc: "Infrastructure files" },
          { key: "chat" as Panel, label: "🤖 Architectural AI", desc: "Ask anything about cloud" },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setPanel(tab.key)}
            className={`px-5 py-2.5 rounded-xl border text-sm font-medium transition-all ${
              panel === tab.key ? "tab-active border-aws-orange/30" : "border-aws-border text-aws-text-muted hover:text-aws-text hover:bg-aws-dark-4"
            }`}
          >
            {tab.label}
            <span className="block text-xs opacity-60 font-normal">{tab.desc}</span>
          </button>
        ))}
      </div>

      {panel === "chat" ? (
        /* Architectural AI Panel */
        <div className="glass-card p-6 animate-fade-in">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-aws-orange to-aws-orange-dark flex items-center justify-center">
              <span className="text-lg">🤖</span>
            </div>
            <div>
              <h2 className="font-bold">Architectural AI</h2>
              <p className="text-xs text-aws-text-muted">Ask cloud architecture questions in plain language</p>
            </div>
            {/* API key indicator */}
            <div className="ml-auto">
              <button
                onClick={() => setShowApiConfig(!showApiConfig)}
                className="text-xs text-aws-text-dim hover:text-aws-text px-2 py-1 rounded border border-aws-border"
              >
                ⚙ API Key
              </button>
            </div>
          </div>
          {showApiConfig && (
            <div className="mb-4 p-3 rounded-lg bg-aws-dark-4 border border-aws-border">
              <label className="text-xs text-aws-text-muted block mb-1">Gemini API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={e => {
                  setApiKey(e.target.value);
                  safeSetWindowKey("__LUMIO_GEMINI_KEY", e.target.value);
                }}
                placeholder="AIza..."
                className="w-full bg-aws-dark-3 border border-aws-border rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-aws-orange/50"
              />
              <p className="text-xs text-aws-text-dim mt-1">
                Free key at <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-aws-orange hover:underline">aistudio.google.com</a>
              </p>
            </div>
          )}
          <ArchitecturalAI />
        </div>
      ) : (
        /* Connect & Upload Panel */
        <div className="space-y-6">
          {/* Input method cards */}
          <div className="grid md:grid-cols-3 gap-4">
            {/* GitHub - Real */}
            <div
              className={`glass-card p-5 cursor-pointer transition-all duration-300 border-2 ${
                mode === "github" ? "border-aws-orange/40 orange-glow" : "border-transparent hover:border-aws-border-light"
              }`}
              onClick={() => setMode(mode === "github" ? "none" : "github")}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-aws-dark-4 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-aws-text">
                    <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-sm">GitHub (Real)</h3>
                  <p className="text-xs text-aws-text-dim">PAT token required</p>
                </div>
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-aws-green/10 border border-aws-green/20 text-aws-green">Live</span>
              </div>
              <p className="text-xs text-aws-text-muted">Scan real repos with GitHub API. Needs a Personal Access Token with repo scope.</p>
            </div>

            {/* File Upload */}
            <div
              className={`glass-card p-5 cursor-pointer transition-all duration-300 border-2 border-dashed ${
                isDragging ? "border-aws-orange bg-aws-orange/5" : mode === "upload" ? "border-aws-orange/40" : "border-aws-border hover:border-aws-border-light"
              }`}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFilesDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input ref={fileInputRef} type="file" multiple accept=".tf,.tfvars,.yaml,.yml" className="hidden" onChange={handleFileInput} />
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-aws-dark-4 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-aws-text">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Upload Files</h3>
                  <p className="text-xs text-aws-text-dim">Drag & drop or click</p>
                </div>
                {uploadedFiles.length > 0 && (
                  <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-aws-green/10 border border-aws-green/20 text-aws-green">{uploadedFiles.length} files</span>
                )}
              </div>
              <p className="text-xs text-aws-text-muted">.tf, .tfvars, .yaml, .yml — full real analysis with your Gemini API key.</p>
            </div>

            {/* Cloud Provider / Simulated Repo */}
            <div
              className={`glass-card p-5 cursor-pointer transition-all duration-300 border-2 ${
                mode === "cloud" ? "border-aws-teal/40" : "border-transparent hover:border-aws-border-light"
              }`}
              onClick={() => setMode(mode === "cloud" ? "none" : "cloud")}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-aws-dark-4 flex items-center justify-center text-lg">☁️</div>
                <div>
                  <h3 className="font-semibold text-sm">Cloud Providers</h3>
                  <p className="text-xs text-aws-text-dim">AWS · GCP · Azure</p>
                </div>
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-aws-teal/10 border border-aws-teal/20 text-aws-teal">Mock</span>
              </div>
              <p className="text-xs text-aws-text-muted">Simulate OAuth login to AWS, GCP, or Azure console.</p>
            </div>
          </div>

          {/* GitHub connector */}
          {mode === "github" && (
            <div className="glass-card p-5 animate-fade-up">
              <div className="flex items-center gap-2 mb-4">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-aws-text">
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                </svg>
                <h3 className="font-semibold">Real GitHub Repository</h3>
              </div>
              <GitHubConnector onFilesReady={handleGitHubFiles} />
              <div className="mt-4 pt-4 border-t border-aws-border">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-aws-text-dim">Or use sample repo for demo:</span>
                </div>
                <button
                  onClick={handleSimulatedRepo}
                  className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg bg-aws-dark-4 border border-aws-border hover:border-aws-border-light text-aws-text-muted hover:text-aws-text transition-all"
                >
                  <span>🎭</span>
                  Use simulated repo (myorg/production-infra) with pre-built results
                </button>
              </div>
            </div>
          )}

          {/* Cloud provider connector */}
          {mode === "cloud" && (
            <div className="glass-card p-5 animate-fade-up">
              <h3 className="font-semibold mb-4">Cloud Provider Console (Simulated OAuth)</h3>
              <CloudProviderConnector />
              <div className="mt-4 pt-4 border-t border-aws-border">
                <p className="text-xs text-aws-text-dim mb-3">
                  After connecting a provider, click below to load simulated infrastructure data from that account:
                </p>
                <button
                  onClick={handleSimulatedRepo}
                  className="px-4 py-2 bg-aws-orange/10 border border-aws-orange/30 text-aws-orange text-sm rounded-lg hover:bg-aws-orange/20 transition-all font-medium"
                >
                  Load Infrastructure from Connected Account →
                </button>
              </div>
            </div>
          )}

          {/* Upload file viewer */}
          {mode === "upload" && uploadedFiles.length > 0 && (
            <div className="glass-card p-5 animate-fade-up">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Uploaded Files</h3>
                <span className="text-xs text-aws-text-dim">{uploadedFiles.length} file{uploadedFiles.length > 1 ? "s" : ""} ready</span>
              </div>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 mb-3">
                {uploadedFiles.map(file => (
                  <button
                    key={file.name}
                    onClick={() => setSelectedFile(selectedFile?.name === file.name ? null : file)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      selectedFile?.name === file.name ? "border-aws-orange/50 bg-aws-orange/5" : "border-aws-border hover:border-aws-border-light bg-aws-dark-4"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span>{file.type === "terraform" ? "🏗️" : "☸️"}</span>
                      <span className="text-sm font-medium truncate">{file.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${file.type === "terraform" ? "bg-purple-500/15 text-purple-400" : "bg-blue-500/15 text-blue-400"}`}>
                        {file.type}
                      </span>
                      <span className="text-xs text-aws-text-dim">{file.size}</span>
                    </div>
                  </button>
                ))}
              </div>
              {selectedFile && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-aws-text-muted font-medium">{selectedFile.name}</span>
                    <button onClick={() => setSelectedFile(null)} className="text-xs text-aws-text-dim hover:text-aws-text">✕</button>
                  </div>
                  <div className="code-block max-h-52 overflow-y-auto">
                    {selectedFile.content.split("\n").map((line, i) => (
                      <span key={i} className="code-neutral">
                        <span className="select-none text-aws-text-dim mr-3 text-xs">{String(i + 1).padStart(3, " ")}</span>
                        {line}{"\n"}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* API Config */}
          {mode === "upload" && uploadedFiles.length > 0 && (
            <div className="glass-card p-4 border-aws-orange/10">
              <button
                onClick={() => setShowApiConfig(!showApiConfig)}
                className="flex items-center gap-2 text-sm text-aws-text-muted hover:text-aws-text w-full"
              >
                <span>⚙️</span>
                <span>Gemini API Configuration {showApiConfig ? "▲" : "▼"}</span>
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-aws-orange/10 text-aws-orange border border-aws-orange/20">Required for real analysis</span>
              </button>
              {showApiConfig && (
                <div className="mt-3">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={e => {
                      setApiKey(e.target.value);
                      safeSetWindowKey("__LUMIO_GEMINI_KEY", e.target.value);
                    }}
                    placeholder="AIza..."
                    className="w-full bg-aws-dark-3 border border-aws-border rounded-lg px-3 py-2 text-sm text-aws-text focus:outline-none focus:border-aws-orange/50 font-mono"
                  />
                  <p className="text-xs text-aws-text-dim mt-1.5">
                    Free key at <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-aws-orange hover:underline">aistudio.google.com</a> · No billing required for Gemini 2.0 Flash
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Start analysis button */}
          {((mode === "upload" && uploadedFiles.length > 0)) && (
            <div className="flex justify-center animate-fade-up">
              <button
                onClick={() => onFilesReady(uploadedFiles, false)}
                className="px-8 py-3.5 bg-aws-orange hover:bg-aws-orange-dark text-black font-bold rounded-xl transition-all duration-200 orange-glow hover:scale-105 active:scale-95 flex items-center gap-2.5 text-base"
              >
                <span>🚀</span>
                Start Analysis
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </button>
            </div>
          )}

          {/* Info cards */}
          <div className="grid md:grid-cols-4 gap-3 mt-4">
            {[
              { icon: "🔒", title: "Client-Side Processing", desc: "Files analyzed locally. Nothing stored." },
              { icon: "⚡", title: "Parallel Scanning", desc: "Cost + security scans via Redis queues." },
              { icon: "🤖", title: "Multi-Agent AI", desc: "LangGraph: FinOps + Security + Coordinator." },
              { icon: "☁️", title: "Multi-Cloud", desc: "AWS, GCP, Azure support." },
            ].map(card => (
              <div key={card.title} className="glass-card p-3.5 text-center metric-card">
                <div className="text-xl mb-1.5">{card.icon}</div>
                <h4 className="font-semibold text-xs mb-1">{card.title}</h4>
                <p className="text-aws-text-dim text-xs leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
