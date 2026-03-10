"use client";
import { useState, useRef, useEffect } from "react";
import { safeGetWindowKey } from "@/lib/storage";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  "Should I use EKS or ECS for containerized workloads?",
  "What's the difference between RDS and DynamoDB?",
  "How do I design a multi-region active-active architecture?",
  "What's the cheapest way to host a static website on AWS?",
  "How should I structure my VPC for a 3-tier application?",
  "When should I use Spot instances vs On-Demand?",
  "What's the best way to handle secrets in Kubernetes?",
  "How do I implement zero-trust networking in AWS?",
];

export default function ArchitecturalAI() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "👋 I'm LUMIO's Architectural AI — ask me anything about cloud architecture, AWS/GCP/Azure services, infrastructure design patterns, or best practices. I explain everything in plain language.",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [context, setContext] = useState<"general" | "aws" | "gcp" | "azure">("general");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const userText = text || input.trim();
    if (!userText || isLoading) return;

    setInput("");
    const userMsg: Message = { role: "user", content: userText, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const apiKey = safeGetWindowKey("__LUMIO_GEMINI_KEY") ||
        process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";

      if (!apiKey) {
        throw new Error("No API key configured. Please add your Gemini API key in the configuration panel.");
      }

      const history = messages.slice(-6).map(m => `${m.role === "user" ? "Human" : "Assistant"}: ${m.content}`).join("\n");

      const systemPrompt = `You are LUMIO's Architectural AI — a senior cloud architect with deep expertise in AWS, GCP, and Azure. 
Your role: Answer cloud architecture questions in clear, plain English. Avoid jargon. Use analogies. Be specific with service names and pricing when relevant.
Focus: ${context === "general" ? "all major cloud providers" : context.toUpperCase()}.
Previous conversation:
${history}

Guidelines:
- Use bullet points and clear structure when listing options
- Always mention trade-offs (cost, complexity, scale)
- Recommend specific services by name
- Give concrete examples with rough cost estimates when relevant
- Keep responses focused and actionable (max 300 words)`;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\nHuman: ${userText}` }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 800 },
        }),
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate a response.";

      setMessages(prev => [...prev, { role: "assistant", content: reply, timestamp: new Date() }]);
    } catch (e) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `⚠️ ${e instanceof Error ? e.message : "Something went wrong. Please try again."}`,
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatMessage = (content: string) => {
    // Simple markdown-like formatting
    return content
      .split("\n")
      .map((line, i) => {
        if (line.startsWith("**") && line.endsWith("**")) {
          return <div key={i} className="font-bold mt-2">{line.replace(/\*\*/g, "")}</div>;
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return <div key={i} className="flex gap-2 mt-1"><span className="text-aws-orange mt-0.5 flex-shrink-0">•</span><span>{line.slice(2)}</span></div>;
        }
        if (line.startsWith("### ")) {
          return <div key={i} className="font-semibold text-aws-orange mt-2">{line.slice(4)}</div>;
        }
        if (line.startsWith("## ")) {
          return <div key={i} className="font-bold text-base mt-2">{line.slice(3)}</div>;
        }
        if (line.match(/^\d+\. /)) {
          return <div key={i} className="flex gap-2 mt-1"><span className="text-aws-orange flex-shrink-0">{line.match(/^\d+/)![0]}.</span><span>{line.replace(/^\d+\. /, "")}</span></div>;
        }
        if (line.trim() === "") return <div key={i} className="h-2" />;
        return <div key={i}>{line.replace(/\*\*(.*?)\*\*/g, "$1")}</div>;
      });
  };

  return (
    <div className="flex flex-col h-full max-h-[700px]">
      {/* Context selector */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs text-aws-text-muted">Cloud focus:</span>
        {[
          { id: "general", label: "All Clouds" },
          { id: "aws", label: "AWS" },
          { id: "gcp", label: "GCP" },
          { id: "azure", label: "Azure" },
        ].map(opt => (
          <button
            key={opt.id}
            onClick={() => setContext(opt.id as typeof context)}
            className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
              context === opt.id ? "tab-active border-aws-orange/30" : "border-aws-border text-aws-text-dim hover:text-aws-text"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Message area */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-0">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold
              ${msg.role === "user" ? "bg-aws-dark-4 border border-aws-border text-aws-text" : "bg-gradient-to-br from-aws-orange to-aws-orange-dark text-black"}`}>
              {msg.role === "user" ? "U" : "L"}
            </div>
            <div className={`max-w-[80%] rounded-xl p-3.5 text-sm leading-relaxed
              ${msg.role === "user"
                ? "bg-aws-dark-4 border border-aws-border text-aws-text"
                : "glass-card text-aws-text"
              }`}>
              <div className="space-y-0.5">{formatMessage(msg.content)}</div>
              <div className="text-[10px] text-aws-text-dim mt-2">
                {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-aws-orange to-aws-orange-dark text-black flex items-center justify-center text-xs font-bold">L</div>
            <div className="glass-card p-3.5 rounded-xl">
              <div className="flex gap-1.5 items-center">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-aws-orange animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
                <span className="text-xs text-aws-text-muted ml-1">Reasoning...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggested questions */}
      {messages.length === 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.slice(0, 4).map(q => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-aws-dark-4 border border-aws-border text-aws-text-muted hover:text-aws-text hover:border-aws-border-light transition-all text-left"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Ask about cloud architecture, services, costs, or design patterns..."
          rows={2}
          className="flex-1 bg-aws-dark-3 border border-aws-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-aws-orange/50 text-aws-text resize-none"
        />
        <button
          onClick={() => sendMessage()}
          disabled={isLoading || !input.trim()}
          className="px-4 py-2 bg-aws-orange hover:bg-aws-orange-dark text-black font-bold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed self-end flex-shrink-0"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
      <p className="text-xs text-aws-text-dim mt-2 text-center">Powered by Gemini 2.0 Flash • Shift+Enter for new line</p>
    </div>
  );
}
