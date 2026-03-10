"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeSetItem } from "@/lib/storage";

function AWSLoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phase, setPhase] = useState<"login" | "mfa" | "success">("login");
  const [mfaCode, setMfaCode] = useState("");
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("return") || "/";

  const handleSignIn = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) return;
    setPhase("mfa");
  };

  const handleMFA = (e: React.MouseEvent) => {
    e.preventDefault();
    setPhase("success");
    setTimeout(() => {
      safeSetItem("lumio_aws_connected", "true");
      safeSetItem("lumio_aws_account", email || "admin@company.com");
      safeSetItem("lumio_aws_account_id", "123456789012");
      safeSetItem("lumio_aws_region", "us-east-1");
      const sep = returnTo.includes("?") ? "&" : "?";
      router.push(returnTo + sep + "cloud_connected=aws");
    }, 1500);
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "8px 10px", border: "1px solid #888C8C",
    borderRadius: 3, fontSize: 14, outline: "none", boxSizing: "border-box",
    color: "#0f1111", background: "#fff",
  };

  const btnStyle: React.CSSProperties = {
    width: "100%", background: "linear-gradient(to bottom, #f7dfa5, #f0c14b)",
    border: "1px solid #a88734", borderRadius: 3, padding: "9px 10px",
    fontSize: 14, cursor: "pointer", color: "#111",
  };

  return (
    <div style={{ fontFamily: "Amazon Ember, Helvetica Neue, Arial, sans-serif", minHeight: "100vh", background: "#fff", display: "flex", flexDirection: "column" }}>
      {/* AWS Top bar */}
      <div style={{ background: "#232F3E", padding: "8px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="32" height="20" viewBox="0 0 80 48" fill="none">
            <path d="M20 38c-5.5 4-13.5 6-20 6 0-.3.1-.4.2-.4 5.2-3 11.5-4.6 18.2-4.6.5 0 .9 0 1.3.1-.8-.6-2-1.1-3-1.7-1.3-.6-2.6-1.3-3.8-2.1-1.2-.8-2.2-1.8-3-3-.8-1.2-1.1-2.6-.6-3.9.3-.9.8-1.6 1.7-2.1.7-.4 1.5-.7 2.4-.9.8-.1 1.7-.1 2.5.1.8.3 1.5.6 2.1 1.1 1 .9 1.6 2.2 1.6 3.6 0 .8-.2 1.7-.6 2.4-.4.8-.9 1.5-1.5 2.1l-.8.7 1.2.6c1.9.9 3.9 1.8 5.3 3.5.3.4.6.8.7 1.3.1.4 0 .9-.2 1.2-.2.3-.5.6-.8.7-.4.1-.8.1-1.1 0-.4-.1-.7-.3-1-.5z" fill="#FF9900"/>
            <text x="26" y="36" fill="white" fontSize="16" fontWeight="700" fontFamily="Arial,sans-serif">AWS</text>
          </svg>
        </div>
        <span style={{ color: "#ccc", fontSize: 12 }}>Amazon Web Services</span>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px", background: "#f2f3f3" }}>
        <div style={{ width: "100%", maxWidth: 360 }}>
          {phase === "success" ? (
            <div style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 4, padding: 32, textAlign: "center" }}>
              <div style={{ width: 48, height: 48, background: "#067D62", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0f1111", marginBottom: 8 }}>Signed in successfully</h2>
              <p style={{ color: "#565959", fontSize: 14 }}>Redirecting to LUMIO AI...</p>
              <div style={{ marginTop: 16, height: 3, background: "#f2f3f3", borderRadius: 2, overflow: "hidden" }}>
                <div style={{ height: "100%", background: "#FF9900", width: "100%", animation: "progress 1.4s ease forwards" }} />
              </div>
            </div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 4, padding: "24px 28px" }}>
              {phase === "login" ? (
                <>
                  <div style={{ textAlign: "center", marginBottom: 20 }}>
                    <svg width="60" height="36" viewBox="0 0 80 48" fill="none">
                      <path d="M20 38c-5.5 4-13.5 6-20 6 0-.3.1-.4.2-.4 5.2-3 11.5-4.6 18.2-4.6.5 0 .9 0 1.3.1-.8-.6-2-1.1-3-1.7-1.3-.6-2.6-1.3-3.8-2.1-1.2-.8-2.2-1.8-3-3-.8-1.2-1.1-2.6-.6-3.9.3-.9.8-1.6 1.7-2.1.7-.4 1.5-.7 2.4-.9.8-.1 1.7-.1 2.5.1.8.3 1.5.6 2.1 1.1 1 .9 1.6 2.2 1.6 3.6 0 .8-.2 1.7-.6 2.4-.4.8-.9 1.5-1.5 2.1l-.8.7 1.2.6c1.9.9 3.9 1.8 5.3 3.5.3.4.6.8.7 1.3.1.4 0 .9-.2 1.2-.2.3-.5.6-.8.7-.4.1-.8.1-1.1 0-.4-.1-.7-.3-1-.5z" fill="#FF9900"/>
                      <text x="26" y="36" fill="#232F3E" fontSize="16" fontWeight="700" fontFamily="Arial,sans-serif">AWS</text>
                    </svg>
                    <h1 style={{ fontSize: 22, fontWeight: 400, color: "#0f1111", margin: "8px 0 0" }}>Sign in</h1>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: "block", fontWeight: 700, fontSize: 14, color: "#0f1111", marginBottom: 4 }}>Root user email address</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" style={inputStyle} onKeyDown={e => e.key === "Enter" && handleSignIn(e as any)} />
                  </div>
                  <p style={{ fontSize: 12, color: "#565959", marginBottom: 16 }}>Are you signing in to a member account? <span style={{ color: "#c7511f", cursor: "pointer" }}>Sign in using root user email</span></p>
                  <button onClick={handleSignIn} style={btnStyle}>Next</button>
                  <div style={{ marginTop: 14, borderTop: "1px solid #e7e7e7", paddingTop: 12, textAlign: "center", fontSize: 13 }}>
                    <span style={{ color: "#c7511f", cursor: "pointer" }}>Forgot password?</span>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ textAlign: "center", marginBottom: 20 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 400, color: "#0f1111" }}>Multi-factor authentication</h2>
                    <p style={{ fontSize: 13, color: "#565959", marginTop: 6 }}>Enter the MFA code from your authenticator app.</p>
                  </div>
                  <div style={{ background: "#f0f2f2", border: "1px solid #d5d9d9", borderRadius: 3, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#0f1111" }}>
                    Signing in as: <strong>{email}</strong>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: "block", fontWeight: 700, fontSize: 14, color: "#0f1111", marginBottom: 4 }}>MFA code</label>
                    <input type="text" value={mfaCode} onChange={e => setMfaCode(e.target.value)} placeholder="123456" maxLength={6} style={{ ...inputStyle, letterSpacing: 6, textAlign: "center" }} onKeyDown={e => e.key === "Enter" && handleMFA(e as any)} />
                  </div>
                  <button onClick={handleMFA} style={{ ...btnStyle, marginBottom: 8 }}>Submit</button>
                  <button onClick={() => setPhase("login")} style={{ width: "100%", background: "#fff", border: "1px solid #888C8C", borderRadius: 3, padding: "8px 10px", fontSize: 13, cursor: "pointer", color: "#0f1111" }}>← Back</button>
                </>
              )}
            </div>
          )}
          <div style={{ textAlign: "center", marginTop: 14, fontSize: 12, color: "#555", display: "flex", gap: 10, justifyContent: "center" }}>
            {["Privacy Policy", "Terms of Use", "Cookie Preferences"].map(t => (
              <span key={t} style={{ color: "#c7511f", cursor: "pointer" }}>{t}</span>
            ))}
          </div>
        </div>
      </div>
      <div style={{ background: "#232F3E", padding: "10px 20px", textAlign: "center", color: "#888", fontSize: 12 }}>
        © 2025 Amazon Web Services, Inc. or its affiliates. All rights reserved.
      </div>
      <style>{`@keyframes progress { from { width: 0% } to { width: 100% } }`}</style>
    </div>
  );
}

export default function AWSLoginPage() {
  return (
    <Suspense fallback={<div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:"#f2f3f3", fontFamily:"Arial,sans-serif", color:"#555" }}>Loading...</div>}>
      <AWSLoginContent />
    </Suspense>
  );
}
