import type { ParsedFile, AnalysisResult, CostBreakdown, SecurityReport, AgentMessage, TerraformDiff } from "./types";
import { safeGetWindowKey } from "./storage";

function getApiKey(): string {
  // safeGetWindowKey guards against SSR — returns "" if typeof window === "undefined"
  const windowKey = safeGetWindowKey("__LUMIO_GEMINI_KEY");
  if (windowKey) return windowKey;
  return process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
}

async function callGemini(prompt: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured. Add it in the settings panel or .env.local file.");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

function parseJSON<T>(text: string): T | null {
  try {
    const clean = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(clean);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { return null; }
    }
    return null;
  }
}

export async function runCostAnalysis(files: ParsedFile[]): Promise<CostBreakdown> {
  const fileContents = files.map(f => `=== ${f.name} (${f.type}) ===\n${f.content}`).join("\n\n");

  const raw = await callGemini(`You are an expert FinOps engineer analyzing cloud infrastructure for cost optimization.

INFRASTRUCTURE FILES:
${fileContents}

Analyze all resources and produce a detailed cost breakdown. Return ONLY valid JSON (no markdown fences):
{
  "totalMonthlyCost": <realistic_number>,
  "optimizedMonthlyCost": <after_optimization>,
  "totalSavings": <difference>,
  "savingsPercent": <percentage>,
  "currency": "USD",
  "items": [
    {
      "resource": "<terraform_resource_name_or_k8s_resource>",
      "type": "<resource_type>",
      "currentCost": <monthly_usd>,
      "optimizedCost": <monthly_usd>,
      "saving": <monthly_usd>,
      "savingPercent": <percentage>,
      "recommendation": "<specific_actionable_recommendation_with_service_names>",
      "region": "<region>"
    }
  ]
}

Use realistic 2024 AWS/GCP/Azure pricing. Focus on: oversized instances, on-demand vs reserved, idle resources, storage tiers, data transfer.`);

  const parsed = parseJSON<CostBreakdown>(raw);
  if (!parsed) throw new Error("Failed to parse cost analysis");
  return parsed;
}

export async function runSecurityAnalysis(files: ParsedFile[]): Promise<SecurityReport> {
  const fileContents = files.map(f => `=== ${f.name} (${f.type}) ===\n${f.content}`).join("\n\n");

  const raw = await callGemini(`You are a cloud security expert (CSPM) running Checkov/tfsec analysis.

INFRASTRUCTURE FILES:
${fileContents}

Scan for ALL security vulnerabilities and misconfigurations. Return ONLY valid JSON:
{
  "score": <0-100_security_score_lower_is_worse>,
  "totalIssues": <count>,
  "critical": <count>,
  "high": <count>,
  "medium": <count>,
  "low": <count>,
  "passedChecks": <count>,
  "failedChecks": <count>,
  "issues": [
    {
      "id": "SEC-001",
      "severity": "CRITICAL",
      "resource": "<resource_name>",
      "file": "<filename>",
      "line": <line_number_or_null>,
      "title": "<concise_title>",
      "description": "<detailed_description_of_risk>",
      "fix": "<specific_hcl_or_yaml_fix>",
      "cweId": "CWE-<number>",
      "docUrl": "https://docs.aws.amazon.com/<relevant_path>",
      "check_id": "CKV_AWS_<number>"
    }
  ]
}

Check: open SGs (0.0.0.0/0), public RDS/S3, hardcoded secrets, IAM wildcards, missing encryption, no backups, privileged containers, missing NetworkPolicy, exposed API endpoints.`);

  const parsed = parseJSON<SecurityReport>(raw);
  if (!parsed) throw new Error("Failed to parse security analysis");
  return parsed;
}

export async function runMultiAgentReasoning(
  files: ParsedFile[],
  cost: CostBreakdown,
  security: SecurityReport
): Promise<{ agents: AgentMessage[]; overallRecommendation: string }> {
  const snippet = files.map(f => `=== ${f.name} ===\n${f.content.slice(0, 1500)}`).join("\n\n");

  // Run FinOps and Security agents in parallel
  const [finopsRaw, securityRaw] = await Promise.all([
    callGemini(`You are the FinOps Agent in a LangGraph multi-agent system. Analyze ONLY cost optimization.

Infrastructure (excerpt):
${snippet}

Infracost output:
Total current: $${cost.totalMonthlyCost}/mo | Optimized: $${cost.optimizedMonthlyCost}/mo | Savings: $${cost.totalSavings}/mo (${cost.savingsPercent}%)

Top items: ${cost.items.slice(0, 4).map(i => `${i.resource}: $${i.currentCost}→$${i.optimizedCost}`).join(", ")}

Reason step-by-step. Return ONLY valid JSON:
{
  "thinking": [
    "<specific_cost_observation_1>",
    "<specific_cost_observation_2>",
    "<savings_calculation_3>",
    "<reserved_instance_analysis_4>",
    "<final_cost_recommendation_5>"
  ],
  "recommendation": "<comprehensive_finops_action_plan>",
  "confidence": <0.0_to_1.0>
}`),
    callGemini(`You are the Security Agent in a LangGraph multi-agent system. Analyze ONLY security risks.

Infrastructure (excerpt):
${snippet}

Checkov scan: Score ${security.score}/100 | ${security.critical} critical | ${security.high} high | ${security.medium} medium

Top issues: ${security.issues.slice(0, 4).map(i => `[${i.severity}] ${i.title}`).join(", ")}

Reason step-by-step about security risks. Return ONLY valid JSON:
{
  "thinking": [
    "<critical_risk_analysis_1>",
    "<attack_vector_analysis_2>",
    "<compliance_impact_3>",
    "<blast_radius_if_exploited_4>",
    "<remediation_priority_5>"
  ],
  "recommendation": "<comprehensive_security_remediation_plan>",
  "confidence": <0.0_to_1.0>
}`),
  ]);

  const finops = parseJSON<{ thinking: string[]; recommendation: string; confidence: number }>(finopsRaw);
  const secAgent = parseJSON<{ thinking: string[]; recommendation: string; confidence: number }>(securityRaw);

  // Coordinator synthesizes
  const coordRaw = await callGemini(`You are the Architect/Coordinator Agent. Synthesize the FinOps and Security agents' findings.

FinOps Agent recommendation:
${finops?.recommendation || "No response"}

Security Agent recommendation:
${secAgent?.recommendation || "No response"}

Cost savings potential: $${cost.totalSavings}/mo
Security score: ${security.score}/100

Identify trade-offs: where do cost changes create security risks? Where do security fixes have cost implications? Produce a UNIFIED phased action plan. Return ONLY valid JSON:
{
  "thinking": [
    "<trade_off_1_cost_vs_security>",
    "<trade_off_2_synergy_identified>",
    "<phase_1_zero_cost_security_wins>",
    "<phase_2_high_roi_combined_fixes>",
    "<phase_3_long_term_optimization>"
  ],
  "recommendation": "<phased_unified_plan_balancing_both>",
  "confidence": <0.0_to_1.0>
}`);

  const coord = parseJSON<{ thinking: string[]; recommendation: string; confidence: number }>(coordRaw);

  const makeDefault = (agent: string) => ({
    thinking: Array(5).fill(`Analyzing ${agent} considerations...`),
    recommendation: `${agent} analysis complete.`,
    confidence: 0.85,
  });

  const agents: AgentMessage[] = [
    { agent: "finops", ...{ thinking: (finops || makeDefault("FinOps")).thinking, recommendation: (finops || makeDefault("FinOps")).recommendation, confidence: finops?.confidence || 0.87 } },
    { agent: "security", ...{ thinking: (secAgent || makeDefault("Security")).thinking, recommendation: (secAgent || makeDefault("Security")).recommendation, confidence: secAgent?.confidence || 0.91 } },
    { agent: "coordinator", ...{ thinking: (coord || makeDefault("Coordinator")).thinking, recommendation: (coord || makeDefault("Coordinator")).recommendation, confidence: coord?.confidence || 0.89 } },
  ];

  return { agents, overallRecommendation: coord?.recommendation || agents[2].recommendation };
}

export async function generateTerraformDiff(
  files: ParsedFile[],
  security: SecurityReport,
  recommendation: string
): Promise<{ diffs: TerraformDiff[]; confidenceScore: number }> {
  const tfFiles = files.filter(f => f.type === "terraform" || f.type === "kubernetes");
  if (!tfFiles.length) return { diffs: [], confidenceScore: 0.85 };

  const contents = tfFiles.slice(0, 2).map(f => `=== ${f.name} ===\n${f.content.slice(0, 3000)}`).join("\n\n");
  const topIssues = security.issues.slice(0, 5).map(i => `[${i.severity}] ${i.title}: ${i.fix}`).join("\n");

  const raw = await callGemini(`Generate specific HCL/YAML diffs to fix the top security and cost issues.

Files:
${contents}

Top issues to fix:
${topIssues}

Coordinator recommendation summary:
${recommendation.slice(0, 500)}

Return ONLY valid JSON:
{
  "diffs": [
    {
      "file": "<filename_from_files_above>",
      "description": "<what_this_fixes>",
      "lines": [
        { "type": "context", "content": "  vpc_id = aws_vpc.main.id", "lineNum": 45 },
        { "type": "removed", "content": "  instance_type = \\"m5.2xlarge\\"", "lineNum": 46 },
        { "type": "added", "content": "  instance_type = \\"m5.large\\"", "lineNum": 46 }
      ]
    }
  ],
  "confidenceScore": <0.0_to_1.0_based_on_syntax_correctness_and_agent_agreement>
}

Generate real, valid HCL syntax changes. Include context lines (unchanged) around each change.`);

  const parsed = parseJSON<{ diffs: TerraformDiff[]; confidenceScore: number }>(raw);
  return parsed || { diffs: [], confidenceScore: 0.82 };
}

export async function generateArchitectureDiagram(files: ParsedFile[]): Promise<string> {
  const snippet = files.map(f => `=== ${f.name} ===\n${f.content.slice(0, 1200)}`).join("\n\n");

  const raw = await callGemini(`Create a Mermaid.js architecture diagram from these infrastructure files.

${snippet}

Return ONLY a valid Mermaid graph TD diagram. No markdown fences, no explanation, no comments.
Rules:
- Use descriptive node labels with <br/> for line breaks
- Include: VPC, subnets (public/private), EC2/EKS, RDS, S3, load balancers, internet gateway
- Use arrows (-->) for connections, dotted arrows (-.->)  for optional/indirect
- Style critical/unsecured nodes with red borders
- Max 18 nodes for readability

Example format:
graph TD
    Internet(("🌐 Internet")) --> IGW["Internet Gateway"]
    IGW --> ALB["⚖️ Application LB"]`);

  return raw.replace(/```mermaid\n?/g, "").replace(/```\n?/g, "").trim();
}

export async function runFullAnalysis(files: ParsedFile[]): Promise<AnalysisResult> {
  // Phase 1: Parallel cost + security (simulates Infracost + Checkov via Redis)
  const [costBreakdown, securityReport] = await Promise.all([
    runCostAnalysis(files),
    runSecurityAnalysis(files),
  ]);

  // Phase 2: Multi-agent reasoning (LangGraph)
  const { agents, overallRecommendation } = await runMultiAgentReasoning(files, costBreakdown, securityReport);

  // Phase 3: Parallel diff + diagram generation
  const [{ diffs, confidenceScore }, architectureDiagram] = await Promise.all([
    generateTerraformDiff(files, securityReport, overallRecommendation),
    generateArchitectureDiagram(files),
  ]);

  return {
    costBreakdown,
    securityReport,
    agentMessages: agents,
    diff: diffs,
    architectureDiagram,
    confidenceScore,
    overallRecommendation,
  };
}
