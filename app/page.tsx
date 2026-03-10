"use client";

import { useState } from "react";
import SplashScreen from "@/components/SplashScreen";
import StepIndicator from "@/components/StepIndicator";
import Step1FileInput from "@/components/steps/Step1FileInput";
import Step2Analysis from "@/components/steps/Step2Analysis";
import Step3AgentReasoning from "@/components/steps/Step3AgentReasoning";
import Step4DiffGeneration from "@/components/steps/Step4DiffGeneration";
import Step5Dashboard from "@/components/steps/Step5Dashboard";
import type { AppState, ParsedFile } from "@/lib/types";
import { SIMULATED_RESULT } from "@/lib/simulatedResult";
import { runFullAnalysis } from "@/lib/analysis";
import { safeGetWindowKey, safeSetWindowKey } from "@/lib/storage";

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [state, setState] = useState<AppState>({
    currentStep: 1,
    files: [],
    isSimulated: false,
    analysisResult: null,
    isLoading: false,
    loadingMessage: "",
  });

  const handleReset = () => {
    setState({
      currentStep: 1,
      files: [],
      isSimulated: false,
      analysisResult: null,
      isLoading: false,
      loadingMessage: "",
    });
  };

  const handleFilesReady = async (files: ParsedFile[], isSimulated: boolean) => {
    setState(prev => ({
      ...prev,
      files,
      isSimulated,
      currentStep: 2,
      isLoading: true,
      loadingMessage: "Initializing parallel scan engines...",
    }));

    try {
      if (isSimulated) {
        const steps = [
          [1000, "Running Infracost cost analysis..."],
          [1200, "Running Checkov security scan..."],
          [1000, "FinOps Agent reasoning about cost savings..."],
          [1000, "Security Agent analyzing risk vectors..."],
          [1200, "Coordinator Agent synthesizing recommendations..."],
          [800, "Generating Terraform diff with validation..."],
          [600, "Building architecture diagram..."],
        ] as [number, string][];

        for (const [delay, msg] of steps) {
          await new Promise(r => setTimeout(r, delay));
          setState(prev => ({ ...prev, loadingMessage: msg }));
        }

        setState(prev => ({
          ...prev,
          currentStep: 5,
          isLoading: false,
          analysisResult: SIMULATED_RESULT,
        }));
      } else {
        const apiKey = safeGetWindowKey("__LUMIO_GEMINI_KEY") || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";

        if (!apiKey) {
          throw new Error("Please configure your Gemini API key in the settings panel before running analysis.");
        }

        safeSetWindowKey("__LUMIO_GEMINI_KEY", apiKey);

        setState(prev => ({ ...prev, loadingMessage: "Running cost analysis (Infracost format)..." }));
        await new Promise(r => setTimeout(r, 300));

        const result = await runFullAnalysis(files);

        setState(prev => ({
          ...prev,
          currentStep: 5,
          isLoading: false,
          analysisResult: result,
        }));
      }
    } catch (error) {
      console.error("Analysis error:", error);
      setState(prev => ({ ...prev, isLoading: false, loadingMessage: "" }));
      alert(`Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="min-h-screen bg-aws-dark grid-bg relative">
      {/* BG glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-aws-orange opacity-[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-aws-teal opacity-[0.03] rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-aws-dark-2/90 backdrop-blur-xl border-b border-aws-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-aws-orange to-aws-orange-dark flex items-center justify-center text-sm font-black text-black">
              L
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display font-black text-lg gradient-text-orange tracking-tight">LUMIO</span>
              <span className="text-aws-text-muted text-xs font-normal">AI</span>
              <span className="text-aws-text-dim text-xs hidden sm:inline">Cloud Intelligence</span>
            </div>
          </div>

          <StepIndicator currentStep={state.currentStep} />

          <div className="flex items-center gap-2">
            {state.currentStep > 1 && (
              <button
                onClick={handleReset}
                className="text-xs text-aws-text-muted hover:text-aws-text px-3 py-1.5 rounded-lg border border-aws-border hover:border-aws-border-light transition-all"
              >
                ↺ New Analysis
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Loading overlay */}
      {state.isLoading && (
        <div className="fixed inset-0 bg-aws-dark/85 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="glass-card-bright p-10 max-w-md w-full mx-4 text-center">
            <div className="w-16 h-16 spinner mx-auto mb-5" />
            <h3 className="text-xl font-bold mb-2 gradient-text-orange">LUMIO AI Processing</h3>
            <p className="text-aws-text-muted text-sm mb-5 leading-relaxed">{state.loadingMessage}</p>
            <div className="flex gap-1 justify-center">
              {[0,1,2,3].map(i => (
                <div key={i} className="w-2 h-2 rounded-full bg-aws-orange animate-bounce" style={{ animationDelay: `${i * 0.12}s` }} />
              ))}
            </div>
            <p className="text-xs text-aws-text-dim mt-4">Running parallel AI agents via LangGraph + MCP</p>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {state.currentStep === 1 && (
          <Step1FileInput onFilesReady={handleFilesReady} />
        )}

        {state.currentStep === 2 && state.analysisResult && (
          <Step2Analysis
            costBreakdown={state.analysisResult.costBreakdown}
            securityReport={state.analysisResult.securityReport}
            isSimulated={state.isSimulated}
            onContinue={() => setState(prev => ({ ...prev, currentStep: 3 }))}
          />
        )}

        {state.currentStep === 3 && state.analysisResult && (
          <Step3AgentReasoning
            agents={state.analysisResult.agentMessages}
            isSimulated={state.isSimulated}
            onContinue={() => setState(prev => ({ ...prev, currentStep: 4 }))}
          />
        )}

        {state.currentStep === 4 && state.analysisResult && (
          <Step4DiffGeneration
            diffs={state.analysisResult.diff}
            confidenceScore={state.analysisResult.confidenceScore}
            isSimulated={state.isSimulated}
            onContinue={() => setState(prev => ({ ...prev, currentStep: 5 }))}
          />
        )}

        {state.currentStep === 5 && state.analysisResult && (
          <Step5Dashboard
            result={state.analysisResult}
            files={state.files}
            isSimulated={state.isSimulated}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  );
}
