"use client";
import { useState } from "react";
import type { ParsedFile } from "@/lib/types";

interface GitHubFile {
  name: string;
  path: string;
  type: string;
  size: number;
  download_url: string | null;
  sha: string;
}

interface Props {
  onFilesReady: (files: ParsedFile[], isSimulated: boolean, repoInfo?: { owner: string; repo: string; branch: string }) => void;
}

export default function GitHubConnector({ onFilesReady }: Props) {
  const [token, setToken] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [phase, setPhase] = useState<"idle" | "connecting" | "browsing" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [repoFiles, setRepoFiles] = useState<GitHubFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [repoInfo, setRepoInfo] = useState<{ owner: string; repo: string; branch: string } | null>(null);
  const [progress, setProgress] = useState(0);

  const parseRepoUrl = (url: string): { owner: string; repo: string } | null => {
    const patterns = [
      /github\.com\/([^/]+)\/([^/\s]+)/,
      /^([^/]+)\/([^/\s]+)$/,
    ];
    for (const p of patterns) {
      const m = url.trim().match(p);
      if (m) return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
    }
    return null;
  };

  const fetchWithAuth = async (url: string) => {
    const headers: Record<string, string> = {
      "Accept": "application/vnd.github.v3+json",
    };
    if (token) headers["Authorization"] = `token ${token}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `GitHub API error: ${res.status}`);
    }
    return res.json();
  };

  const scanDirectory = async (owner: string, repo: string, branch: string, path = ""): Promise<GitHubFile[]> => {
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`;
    const items = await fetchWithAuth(url);
    const results: GitHubFile[] = [];

    for (const item of items) {
      if (item.type === "file" && (
        item.name.endsWith(".tf") ||
        item.name.endsWith(".tfvars") ||
        item.name.endsWith(".yaml") ||
        item.name.endsWith(".yml")
      )) {
        results.push(item);
      } else if (item.type === "dir" && !["node_modules", ".git", ".github", "vendor", "test", "tests"].includes(item.name)) {
        try {
          const subItems = await scanDirectory(owner, repo, branch, item.path);
          results.push(...subItems);
        } catch (e) {
          // Skip inaccessible dirs
        }
      }
    }
    return results;
  };

  const handleConnect = async () => {
    if (!repoUrl) { setError("Please enter a repository URL"); return; }
    const parsed = parseRepoUrl(repoUrl);
    if (!parsed) { setError("Invalid repository URL. Use: github.com/owner/repo or owner/repo"); return; }

    setPhase("connecting");
    setError("");
    setProgress(10);

    try {
      // Get default branch
      const repoData = await fetchWithAuth(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`);
      const branch = repoData.default_branch || "main";
      setProgress(30);

      // Scan for terraform/k8s files
      setPhase("loading");
      const files = await scanDirectory(parsed.owner, parsed.repo, branch);
      setProgress(80);

      if (files.length === 0) {
        throw new Error("No Terraform (.tf) or Kubernetes (.yaml) files found in this repository.");
      }

      setRepoInfo({ owner: parsed.owner, repo: parsed.repo, branch });
      setRepoFiles(files);
      setSelectedFiles(new Set(files.slice(0, 10).map(f => f.path)));
      setProgress(100);
      setPhase("browsing");

    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect. Check the URL and token.");
      setPhase("error");
    }
  };

  const handleLoadFiles = async () => {
    if (!repoInfo || selectedFiles.size === 0) return;
    setPhase("loading");
    setProgress(0);

    try {
      const filesToLoad = repoFiles.filter(f => selectedFiles.has(f.path));
      const parsed: ParsedFile[] = [];

      for (let i = 0; i < filesToLoad.length; i++) {
        const file = filesToLoad[i];
        setProgress(Math.round((i / filesToLoad.length) * 100));

        if (file.download_url) {
          const res = await fetch(file.download_url);
          const content = await res.text();
          parsed.push({
            name: file.name,
            type: file.name.endsWith(".tf") || file.name.endsWith(".tfvars") ? "terraform" : "kubernetes",
            content,
            size: `${(file.size / 1024).toFixed(1)} KB`,
          });
        }
      }

      setProgress(100);
      onFilesReady(parsed, false, repoInfo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load files.");
      setPhase("error");
    }
  };

  const toggleFile = (path: string) => {
    setSelectedFiles(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Token input */}
      <div className="glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-medium">GitHub Personal Access Token</span>
          <span className="text-xs px-1.5 py-0.5 rounded bg-aws-orange/15 text-aws-orange border border-aws-orange/20">Required for private repos</span>
        </div>
        <input
          type="password"
          value={token}
          onChange={e => setToken(e.target.value)}
          placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
          className="w-full bg-aws-dark-3 border border-aws-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-aws-orange/50 text-aws-text"
        />
        <p className="text-xs text-aws-text-dim mt-1.5">
          Create at <a href="https://github.com/settings/tokens/new" target="_blank" rel="noopener noreferrer" className="text-aws-orange hover:underline">github.com/settings/tokens</a> — needs <code className="text-xs bg-aws-dark-4 px-1 rounded">repo</code> scope
        </p>
      </div>

      {/* Repo URL */}
      <div className="flex gap-2">
        <input
          value={repoUrl}
          onChange={e => setRepoUrl(e.target.value)}
          placeholder="github.com/myorg/infra-repo or myorg/infra-repo"
          className="flex-1 bg-aws-dark-3 border border-aws-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-aws-orange/50 text-aws-text"
          onKeyDown={e => e.key === "Enter" && handleConnect()}
        />
        <button
          onClick={handleConnect}
          disabled={phase === "connecting" || phase === "loading"}
          className="px-4 py-2.5 bg-aws-orange hover:bg-aws-orange-dark text-black font-bold rounded-lg text-sm transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {phase === "connecting" || phase === "loading" ? (
            <><div className="w-3.5 h-3.5 spinner" /> Scanning...</>
          ) : (
            <>Connect</>
          )}
        </button>
      </div>

      {/* Progress */}
      {(phase === "connecting" || phase === "loading") && (
        <div className="animate-fade-in">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-4 h-4 spinner flex-shrink-0" />
            <span className="text-sm text-aws-text-muted">
              {phase === "connecting" ? "Connecting to GitHub API..." : "Fetching file contents..."}
            </span>
          </div>
          <div className="h-1 bg-aws-dark-4 rounded-full overflow-hidden">
            <div className="h-full bg-aws-orange rounded-full progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
          ⚠️ {error}
        </div>
      )}

      {/* File browser */}
      {phase === "browsing" && repoInfo && (
        <div className="glass-card p-4 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="font-medium text-sm">
                📦 {repoInfo.owner}/{repoInfo.repo}
              </span>
              <span className="text-xs text-aws-text-dim ml-2">branch: {repoInfo.branch}</span>
            </div>
            <span className="text-xs text-aws-green">✓ {repoFiles.length} files found</span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto mb-4">
            {repoFiles.map(file => (
              <label key={file.path} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-aws-dark-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedFiles.has(file.path)}
                  onChange={() => toggleFile(file.path)}
                  className="accent-orange-400"
                />
                <span className="text-sm">{file.name.endsWith(".tf") || file.name.endsWith(".tfvars") ? "🏗️" : "☸️"}</span>
                <span className="text-sm text-aws-text flex-1 truncate">{file.path}</span>
                <span className="text-xs text-aws-text-dim">{(file.size / 1024).toFixed(1)}KB</span>
              </label>
            ))}
          </div>

          <button
            onClick={handleLoadFiles}
            disabled={selectedFiles.size === 0}
            className="w-full py-2.5 bg-aws-orange hover:bg-aws-orange-dark text-black font-bold rounded-lg text-sm transition-all disabled:opacity-50"
          >
            Load {selectedFiles.size} selected file{selectedFiles.size !== 1 ? "s" : ""} & Analyze
          </button>
        </div>
      )}
    </div>
  );
}
